"""Станція «деплой»: знімок → плитки → ONNX-детектор → таблиця вирв + моніторинг.

Вхід — PNG/JPG (тоді `--gsd` вручну) або GeoTIFF у EPSG:3857 (GSD і координати
беруться з тегів файлу). Модель, плитка й поріг — не аргументи, а `release.json`,
який створює `compare.py`: у проді конфігурація змінюється лише новим релізом.

Виходи (out/<ім'я>/):
    craters.csv       рамка в пікселях, conf, діаметр і площа в метрах, lon/lat
    craters.geojson   точки у WGS84 — лише для GeoTIFF, відкривається в QGIS
    overlay.jpg       рамки на зменшеному кадрі
    summary.json      кількість, площа, версія моделі, час, прапорці моніторингу

Приклад:
    python scene.py --image ../06-architectures/data/VHR_28.07.2025_полігон.tif
    python scene.py --image tile.jpg --gsd 0.17
    python scene.py --selftest
"""
from __future__ import annotations

import argparse
import csv
import json
import math
import sys
import time
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "11-edge"))
from detector import Detector  # noqa: E402

OVERLAP = 0.2
K_BBOX = 0.51                 # bbox-формула статті: площа = bbox × 0.51²
MASK_TO_FORMULA = 2.143       # заняття 09: маска SAM / bbox-формула, сумарно на 247 вирвах
TRAIN_GSD = 0.17              # м/піксель зйомки, на якій навчена модель
HIST_FROM = 0.10              # нижче — фоновий шум (заняття 10)
BANDS = [0.10, 0.15, 0.30, 0.45, 0.60, 1.01]
EARTH_R = 6378137.0


# ---------- Плитки й склейка ----------

def origins(length: int, tile: int, stride: int) -> list[int]:
    if length <= tile:
        return [0]
    return sorted({*range(0, length - tile, stride), length - tile})


def merge(boxes: np.ndarray, conf: np.ndarray, iou: float = 0.5, ios: float = 0.7) -> np.ndarray:
    """Індекси після жадібного NMS. Крім IoU дивиться на IoS (перетин / менша рамка):
    обрізок вирви з сусідньої плитки має малий IoU з цілою рамкою, але IoS ≈ 1."""
    order, keep = np.argsort(-conf), []
    area = np.prod(boxes[:, 2:] - boxes[:, :2], axis=1)
    while len(order):
        i, rest = order[0], order[1:]
        keep.append(i)
        tl, br = np.maximum(boxes[i, :2], boxes[rest, :2]), np.minimum(boxes[i, 2:], boxes[rest, 2:])
        inter = np.prod(np.clip(br - tl, 0, None), axis=1)
        dup = (inter / (area[i] + area[rest] - inter + 1e-9) >= iou) | \
              (inter / (np.minimum(area[i], area[rest]) + 1e-9) >= ios)
        order = rest[~dup]
    return np.array(keep, int)


def detect(det, img: np.ndarray, tile: int, conf: float, overlap: float = OVERLAP) -> tuple[np.ndarray, np.ndarray, int]:
    """(рамки, conf, кількість плиток). tile=0 або кадр не більший за плитку — один прохід."""
    h, w = img.shape[:2]
    if not tile or max(h, w) <= tile:
        boxes, c = det(img, conf)
        return boxes, c, 1
    stride, bs, cs = int(tile * (1 - overlap)), [], []
    grid = [(x, y) for y in origins(h, tile, stride) for x in origins(w, tile, stride)]
    for x, y in grid:
        crop = img[y:y + tile, x:x + tile]
        b, c = det(crop, conf)
        ch, cw = crop.shape[:2]
        # рамка торкається внутрішнього краю плитки — це обрізок, цілу побачить сусідня плитка
        cut = ((b[:, 0] < 2) & (x > 0)) | ((b[:, 1] < 2) & (y > 0)) | \
              ((b[:, 2] > cw - 2) & (x + cw < w)) | ((b[:, 3] > ch - 2) & (y + ch < h))
        # але якщо об'єкт більший за перекриття, цілим його не побачить ніхто — лишаємо
        big = np.max(b[:, 2:] - b[:, :2], axis=1, initial=0) > tile * overlap if len(b) else np.zeros(0, bool)
        ok = ~cut | big
        bs.append(b[ok] + [x, y, x, y])
        cs.append(c[ok])
    boxes, c = np.concatenate(bs), np.concatenate(cs)
    keep = merge(boxes, c)
    return boxes[keep], c[keep], len(grid)


# ---------- Геоприв'язка ----------

def georef(path: Path) -> tuple[float, float, float, float] | None:
    """(x0, y0, піксель x, піксель y) у EPSG:3857 із тегів GeoTIFF або None."""
    if path.suffix.lower() not in (".tif", ".tiff"):
        return None
    from PIL import Image
    Image.MAX_IMAGE_PIXELS = None
    with Image.open(path) as im:
        scale, tie, keys = (im.tag_v2.get(t) for t in (33550, 33922, 34735))
    if not (scale and tie and keys):
        return None
    epsg = next((keys[i + 3] for i in range(4, len(keys), 4) if keys[i] == 3072), None)
    if epsg != 3857:
        # ponytail: лише Web Mercator; для UTM та інших CRS — rasterio.warp.transform
        raise SystemExit(f"{path.name}: EPSG:{epsg} не підтримується, перепроєктуйте в EPSG:3857")
    return tie[3] - tie[0] * scale[0], tie[4] + tie[1] * scale[1], scale[0], scale[1]


def to_lonlat(x: float, y: float) -> tuple[float, float]:
    return math.degrees(x / EARTH_R), math.degrees(2 * math.atan(math.exp(y / EARTH_R)) - math.pi / 2)


def ground_gsd(ref: tuple[float, float, float, float], h: int) -> float:
    """Справжні метри на піксель. Меркатор розтягує відстані в 1/cos(широти) разів:
    на широті ~48.5° — у 1.5 раза, площі — у 2.3."""
    _, lat = to_lonlat(ref[0], ref[1] - h / 2 * ref[3])
    return ref[2] * math.cos(math.radians(lat))


# ---------- Моніторинг ----------

def conf_profile(conf: np.ndarray, work: float) -> dict:
    """Частки confidence у смугах і частка low-conf серед передбачень ≥ 0.10."""
    c = conf[conf >= HIST_FROM]
    n = max(len(c), 1)
    return {"n": len(c), "bands": (np.histogram(c, BANDS)[0] / n).round(4).tolist(),
            "low_conf": round(float((c < work).sum() / n), 4)}


def psi(ref: list[float], cur: list[float]) -> float:
    p, q = np.clip(ref, 1e-4, None), np.clip(cur, 1e-4, None)
    return float(np.sum((q - p) * np.log(q / p)))


def flags(profile: dict, reference: dict, gsd: float | None) -> list[str]:
    """Тригери заняття 10 + перевірка масштабу."""
    out = []
    if profile["n"] < 30:
        return ["замало детекцій для висновку про drift (n < 30)"]
    if (v := psi(reference["bands"], profile["bands"])) > 0.25:
        out.append(f"PSI confidence {v:.2f} > 0.25")
    if (d := profile["low_conf"] - reference["low_conf"]) > 0.05:
        out.append(f"low-conf {reference['low_conf']:.2f} → {profile['low_conf']:.2f} (+{100 * d:.0f} в.п.)")
    if gsd and not 1 / 1.5 <= gsd / TRAIN_GSD <= 1.5:
        out.append(f"GSD {gsd:.2f} м/пкс, а модель навчена на {TRAIN_GSD}")
    return out


# ---------- Запуск ----------

def load_release(path: Path) -> dict:
    if not path.exists():
        raise SystemExit(f"немає {path.name} — спершу `python compare.py`")
    return json.loads(path.read_text(encoding="utf-8"))


def run(image: Path, release: dict, out: Path, gsd: float | None = None) -> dict:
    t0 = time.perf_counter()
    img = cv2.imdecode(np.fromfile(str(image), np.uint8), cv2.IMREAD_COLOR)   # imread на Windows не бере кирилицю
    if img is None:
        raise SystemExit(f"не читається {image}")
    h, w = img.shape[:2]
    ref = georef(image)
    if ref:
        gsd = ground_gsd(ref, h)
    t1 = time.perf_counter()
    det = Detector(HERE.parent / release["model"])
    boxes, conf, n_tiles = detect(det, img, release["tile"], HIST_FROM)
    t2 = time.perf_counter()
    prof = conf_profile(conf, release["conf"])
    ok = conf >= release["conf"]
    boxes, conf = boxes[ok], conf[ok]

    rows, feats = [], []
    for i, (b, c) in enumerate(zip(boxes, conf), 1):
        bw, bh = b[2] - b[0], b[3] - b[1]
        row = {"id": i, "conf": round(float(c), 3), **{k: round(float(v), 1) for k, v in zip(("x1", "y1", "x2", "y2"), b)}}
        if gsd:
            row |= {"diam_m": round(float(math.sqrt(bw * bh)) * K_BBOX * gsd, 2),
                    "area_m2": round(float(bw * bh) * K_BBOX ** 2 * gsd ** 2, 2)}
        if ref:
            lon, lat = to_lonlat(ref[0] + (b[0] + b[2]) / 2 * ref[2], ref[1] - (b[1] + b[3]) / 2 * ref[3])
            row |= {"lon": round(lon, 7), "lat": round(lat, 7)}
            feats.append({"type": "Feature", "geometry": {"type": "Point", "coordinates": [row["lon"], row["lat"]]},
                          "properties": {k: row[k] for k in ("id", "conf", "diam_m", "area_m2")}})
        rows.append(row)

    out.mkdir(parents=True, exist_ok=True)
    with (out / "craters.csv").open("w", newline="", encoding="utf-8") as f:
        wr = csv.DictWriter(f, fieldnames=list(rows[0]) if rows else ["id", "conf"])
        wr.writeheader()
        wr.writerows(rows)
    if ref:
        (out / "craters.geojson").write_text(json.dumps({"type": "FeatureCollection", "features": feats}), encoding="utf-8")
    k = min(1.0, 2400 / max(h, w))
    vis = cv2.resize(img, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
    for b in (boxes * k).round().astype(int):
        cv2.rectangle(vis, tuple(map(int, b[:2])), tuple(map(int, b[2:])), (0, 220, 255), 2)
    cv2.imencode(".jpg", vis)[1].tofile(str(out / "overlay.jpg"))

    area = sum(r.get("area_m2", 0) for r in rows)
    summary = {"image": image.name, "size": [w, h], "release": release["version"], "tile": release["tile"],
               "tiles": n_tiles, "conf": release["conf"], "craters": len(rows),
               "gsd_m": round(gsd, 4) if gsd else None,
               "area_m2_bbox_formula": round(area, 1) if gsd else None,
               "area_m2_mask_estimate": round(area * MASK_TO_FORMULA, 1) if gsd else None,
               "sec_read": round(t1 - t0, 2), "sec_detect": round(t2 - t1, 2),
               "monitoring": {**prof, "psi": round(psi(release["reference"]["bands"], prof["bands"]), 3),
                              "flags": flags(prof, release["reference"], gsd)}}
    (out / "summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    return summary


def selftest() -> None:
    # 1) кожна вирва на великому кадрі знаходиться рівно один раз, хоча плитки перекриваються
    rng = np.random.default_rng(0)
    img = np.zeros((1500, 2300, 3), np.uint8)
    truth = []
    for cy in range(60, 1450, 130):
        for cx in range(60, 2250, 130):
            x, y, s = cx + int(rng.integers(-15, 15)), cy + int(rng.integers(-15, 15)), int(rng.integers(8, 35))
            img[y - s:y + s, x - s:x + s] = 255
            truth.append([x - s, y - s, x + s, y + s])

    def fake(crop, conf):      # «ідеальний» детектор: зв'язні компоненти, бачить і обрізки
        n, _, st, _ = cv2.connectedComponentsWithStats(crop[:, :, 0])
        b = np.array([[x, y, x + w, y + h] for x, y, w, h, _ in st[1:n]], float).reshape(-1, 4)
        return b, np.linspace(.9, .5, len(b))
    boxes, _, n = detect(fake, img, 640, .1)
    assert n == 5 * 3 and sorted(boxes.astype(int).tolist()) == sorted(truth), (n, len(boxes), len(truth))
    # 2) обрізок (IoS = 1, IoU мале) — дубль; сусідня вирва — ні
    b = np.array([[0, 0, 100, 100], [0, 0, 100, 20], [90, 0, 190, 100]], float)
    assert merge(b, np.array([.9, .8, .7])).tolist() == [0, 2]
    # 3) Меркатор: 111 319.49 м = 1° на екваторі; на 60° пів пікселя
    assert abs(to_lonlat(111319.4908, 0)[0] - 1) < 1e-6
    y60 = EARTH_R * math.log(math.tan(math.pi / 4 + math.radians(60) / 2))
    assert abs(ground_gsd((0, y60, 1.0, 1.0), 0) - 0.5) < 1e-9
    # 4) моніторинг мовчить на референсі й спрацьовує на зсуві та чужому GSD
    good = conf_profile(np.linspace(.1, .7, 200), .25)
    bad = conf_profile(np.linspace(.1, .3, 200), .25)
    assert flags(good, good, 0.17) == [] and len(flags(bad, good, 0.4)) == 3
    print("selftest ok")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--image", type=Path)
    ap.add_argument("--gsd", type=float, help="м/піксель, якщо файл без геоприв'язки")
    ap.add_argument("--release", type=Path, default=HERE / "out" / "release.json")
    ap.add_argument("--selftest", action="store_true")
    args = ap.parse_args()
    if args.selftest:
        return selftest()
    if not args.image:
        ap.error("--image обов'язковий")
    s = run(args.image, load_release(args.release), HERE / "out" / args.image.stem, args.gsd)
    print(json.dumps(s, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
