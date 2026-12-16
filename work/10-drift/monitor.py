"""Моніторинг детектора: розподіл confidence, метрики по серіях і drift.

Оцінює донавчений детектор із заняття 08 на `val` і `test` grouped split:
1. `out/detections.csv` — передбачення (conf >= --score-conf) і чи це TP.
2. `out/images.csv` — по кадру: серія, розмір, n_gt, n_pred, max/mean conf,
   TP/FP/FN при робочому порозі, ознаки зображення для drift.
3. `out/confidence_hist.csv` — розподіл confidence у смугах
   <0.15, 0.15–0.30, 0.30–0.45, 0.45–0.60, ≥0.60.
4. `out/monitor_metrics.csv` — P/R/F1, частка low-conf кадрів тощо.
5. `out/drift_summary.csv` — PSI confidence + KS/PSI ознак зображень між
   референсом (`--baseline`, за замовчуванням val) і новим батчем
   (`--current`, за замовчуванням test), разом із розрізом за серіями.

Приклад:
    python monitor.py --splits val test --baseline val --current test
    python monitor.py --selftest
"""
from __future__ import annotations

import argparse
import csv
from pathlib import Path

import cv2
import numpy as np
from ultralytics import YOLO
from ultralytics.data.utils import IMG_FORMATS, check_det_dataset, img2label_paths

HERE = Path(__file__).resolve().parent
L07 = HERE.parent / "07-data"
GROUPED = L07 / "data" / "grouped" / "data.yaml"
MANIFEST = L07 / "out" / "manifest_split.csv"
WEIGHTS = HERE.parent / "08-finetune" / "runs" / "grouped_C_s0" / "weights" / "best.pt"
BAND_EDGES = [0.0, 0.15, 0.30, 0.45, 0.60, 1.01]
BAND_LABELS = ["<0.15", "0.15–0.30", "0.30–0.45", "0.45–0.60", "≥0.60"]
FEATURES = ("brightness", "contrast", "sharpness", "edge_density", "saturation")


def write_csv(path: Path, rows: list[dict], fields: list[str] | None = None) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fields or list(rows[0]))
        w.writeheader()
        w.writerows(rows)


def list_images(data: dict, split: str) -> list[Path]:
    src = data[split]
    out = []
    for s in src if isinstance(src, list) else [src]:
        s = Path(s)
        if s.is_dir():
            out += sorted(p for p in s.rglob("*") if p.suffix[1:].lower() in IMG_FORMATS)
        else:
            out += [Path(line.strip()) for line in s.read_text(encoding="utf-8").splitlines() if line.strip()]
    return out


def load_manifest() -> dict[str, str]:
    """basename -> серія; manifest_split має split `valid`, а data.yaml — `val`."""
    out = {}
    for r in csv.DictReader(MANIFEST.open(encoding="utf-8")):
        out[r["file"]] = r["series"]
    return out


def gt_boxes(img: Path, w: int, h: int) -> np.ndarray:
    label = Path(img2label_paths([str(img)])[0])
    rows = [list(map(float, l.split())) for l in label.read_text().splitlines() if l.strip()] \
        if label.exists() else []
    out = [[(cx - bw / 2) * w, (cy - bh / 2) * h, (cx + bw / 2) * w, (cy + bh / 2) * h]
           for _, cx, cy, bw, bh in rows]
    return np.array(out, dtype=float).reshape(-1, 4)


def iou_matrix(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    if not len(a) or not len(b):
        return np.zeros((len(a), len(b)))
    tl = np.maximum(a[:, None, :2], b[None, :, :2])
    br = np.minimum(a[:, None, 2:], b[None, :, 2:])
    inter = np.prod(np.clip(br - tl, 0, None), axis=2)
    area = lambda x: (x[:, 2] - x[:, 0]) * (x[:, 3] - x[:, 1])
    return inter / (area(a)[:, None] + area(b)[None, :] - inter + 1e-9)


def match(pred: np.ndarray, conf: np.ndarray, gt: np.ndarray, thr: float = 0.5) -> tuple[np.ndarray, np.ndarray]:
    """Жадібне зіставлення від найвпевненіших: одна розмічена вирва — один TP."""
    order = np.argsort(-conf)
    is_tp = np.zeros(len(pred), bool)
    gt_conf = np.zeros(len(gt))
    if len(pred) and len(gt):
        ious = iou_matrix(pred, gt)
        used = np.zeros(len(gt), bool)
        for i in order:
            free = np.where(~used, ious[i], -1)
            j = int(np.argmax(free))
            if free[j] >= thr:
                is_tp[i] = True
                gt_conf[j] = conf[i]
                used[j] = True
    return is_tp, gt_conf


def binary_entropy(p: float) -> float:
    p = min(max(float(p), 1e-9), 1 - 1e-9)
    return -(p * np.log2(p) + (1 - p) * np.log2(1 - p))


def image_features(path: Path, max_side: int = 512) -> dict:
    img = cv2.imread(str(path))
    if img is None:
        raise OSError(f"не читається {path}")
    h, w = img.shape[:2]
    scale = max_side / max(h, w)
    if scale < 1:
        img = cv2.resize(img, (max(1, round(w * scale)), max(1, round(h * scale))), interpolation=cv2.INTER_AREA)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32)
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    gx = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)
    mag = np.hypot(gx, gy)
    lap = cv2.Laplacian(gray, cv2.CV_32F)
    return {
        "width": int(w), "height": int(h),
        "brightness": round(float(gray.mean() / 255.0), 4),
        "contrast": round(float(gray.std() / 255.0), 4),
        "sharpness": round(float(np.log1p(lap.var())), 4),
        "edge_density": round(float((mag > 80).mean()), 4),
        "saturation": round(float(hsv[:, :, 1].mean() / 255.0), 4),
    }


def hist_probs(values: np.ndarray, edges: list[float]) -> np.ndarray:
    hist, _ = np.histogram(values, bins=edges)
    total = hist.sum()
    return hist / total if total else np.zeros(len(edges) - 1)


def psi(ref: np.ndarray, cur: np.ndarray, edges: list[float] | None = None, bins: int = 10) -> float:
    if len(ref) < 2 or len(cur) < 2:
        return 0.0
    if edges is None:
        qs = np.linspace(0, 1, bins + 1)
        e = np.unique(np.quantile(ref, qs))
        if len(e) < 3:
            return 0.0
        e[0], e[-1] = -np.inf, np.inf
        edges = e.tolist()
    p = np.clip(hist_probs(np.asarray(ref, float), edges), 1e-6, None)
    q = np.clip(hist_probs(np.asarray(cur, float), edges), 1e-6, None)
    p, q = p / p.sum(), q / q.sum()
    return float(np.sum((p - q) * np.log(p / q)))


def ks_stat(ref: np.ndarray, cur: np.ndarray) -> float:
    if len(ref) < 2 or len(cur) < 2:
        return 0.0
    a, b = np.sort(np.asarray(ref, float)), np.sort(np.asarray(cur, float))
    grid = np.unique(np.concatenate([a, b]))
    cdf_a = np.searchsorted(a, grid, side="right") / len(a)
    cdf_b = np.searchsorted(b, grid, side="right") / len(b)
    return float(np.max(np.abs(cdf_a - cdf_b)))


def aggregate(detections: list[dict], images: list[dict], score_conf: float, work_conf: float,
              hist_conf: float) -> tuple[list[dict], list[dict]]:
    """Повертає (confidence_hist, monitor_metrics) для split і розрізу series.

    Розподіл confidence й частка low-confidence рахуються для передбачень
    >= hist_conf (за замовчуванням 0.10) — усе, що нижче, це фоновий шум.
    """
    hist_rows, metric_rows = [], []
    splits = sorted({r["split"] for r in images})
    for split in splits:
        ims = [r for r in images if r["split"] == split]
        groups = [("all", ims)] + [(s, [r for r in ims if r["series"] == s])
                                   for s in sorted({r["series"] for r in ims})]
        for group, rows in groups:
            if not rows:
                continue
            files = {r["file"] for r in rows}
            dets = [d for d in detections if d["split"] == split and d["file"] in files
                    and d["conf"] >= hist_conf]
            confs = np.array([d["conf"] for d in dets], float)
            total_det = len(confs)
            for lo, hi, label in zip(BAND_EDGES[:-1], BAND_EDGES[1:], BAND_LABELS):
                n = int(((confs >= lo) & (confs < hi)).sum())
                hist_rows.append({"split": split, "group": group, "band": label, "n": n,
                                  "share": round(n / total_det, 4) if total_det else 0})
            tp = sum(r["TP"] for r in rows)
            fp = sum(r["FP"] for r in rows)
            fn = sum(r["FN"] for r in rows)
            p = tp / (tp + fp) if tp + fp else 0.0
            rec = tp / (tp + fn) if tp + fn else 0.0
            f1 = 2 * p * rec / (p + rec) if p + rec else 0.0
            metric_rows.append({
                "split": split, "group": group, "images": len(rows),
                "boxes": sum(r["n_gt"] for r in rows), "TP": tp, "FP": fp, "FN": fn,
                "P": round(p, 3), "R": round(rec, 3), "F1": round(f1, 3),
                "mean_top_conf": round(float(np.mean([r["max_conf"] for r in rows])), 3),
                "low_det_share": round(float((confs < work_conf).mean()), 3) if total_det else 0,
                "frame_low_share": round(float(np.mean([r["n_ambig"] > 0 for r in rows])), 3),
                "empty_frames": round(float(np.mean([r["n_pred"] == 0 for r in rows])), 3),
            })
    return hist_rows, metric_rows


def drift_table(images: list[dict], detections: list[dict], baseline: str, current: str,
                hist_conf: float) -> list[dict]:
    base_ims = [r for r in images if r["split"] == baseline]
    cur_ims = [r for r in images if r["split"] == current]
    scopes = [("all", base_ims, cur_ims)]
    for s in sorted({r["series"] for r in cur_ims}):
        b = [r for r in base_ims if r["series"] == s]
        c = [r for r in cur_ims if r["series"] == s]
        if b and c:
            scopes.append((s, b, c))
    rows = []
    for scope, b, c in scopes:
        bf, cf = {r["file"] for r in b}, {r["file"] for r in c}
        bd = np.array([d["conf"] for d in detections if d["split"] == baseline and d["file"] in bf
                       and d["conf"] >= hist_conf], float)
        cd = np.array([d["conf"] for d in detections if d["split"] == current and d["file"] in cf
                       and d["conf"] >= hist_conf], float)
        row = {
            "scope": scope, "ref_split": baseline, "cur_split": current,
            "ref_images": len(b), "cur_images": len(c),
            "ref_dets": int(len(bd)), "cur_dets": int(len(cd)),
            "ref_mean_top_conf": round(float(np.mean([r["max_conf"] for r in b])), 3) if b else 0,
            "cur_mean_top_conf": round(float(np.mean([r["max_conf"] for r in c])), 3) if c else 0,
            "conf_psi": round(psi(bd, cd, BAND_EDGES), 4),
            "top_conf_ks": round(ks_stat([r["max_conf"] for r in b], [r["max_conf"] for r in c]), 4),
        }
        for feat in FEATURES:
            a = np.array([r[feat] for r in b], float)
            d = np.array([r[feat] for r in c], float)
            row[f"ref_{feat}"] = round(float(a.mean()), 4) if len(a) else 0
            row[f"cur_{feat}"] = round(float(d.mean()), 4) if len(d) else 0
            row[f"{feat}_ks"] = round(ks_stat(a, d), 4)
            row[f"{feat}_psi"] = round(psi(a, d), 4)
        rows.append(row)
    return rows


def selftest() -> None:
    gt = np.array([[0, 0, 10, 10], [20, 20, 30, 30]], float)
    pred = np.array([[0, 0, 10, 10], [1, 1, 10, 10], [50, 50, 60, 60], [20, 20, 29, 29]], float)
    conf = np.array([0.9, 0.8, 0.7, 0.3])
    is_tp, gt_conf = match(pred, conf, gt)
    assert is_tp.tolist() == [True, False, False, True]
    assert gt_conf.tolist() == [0.9, 0.3]
    tp = int(((conf >= 0.5) & is_tp).sum())
    fp = int(((conf >= 0.5) & ~is_tp).sum())
    fn = int((gt_conf < 0.5).sum())
    assert (tp, fp, fn) == (1, 2, 1)
    a = np.linspace(0, 1, 100)
    assert abs(psi(a, a, BAND_EDGES)) < 1e-9 and ks_stat(a, a) == 0
    assert psi(a, a * 0.2 + 0.4, BAND_EDGES) > 0.25
    assert 0 <= ks_stat(a, a * 0.2 + 0.4) <= 1
    print("selftest ok")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--weights", type=Path, default=WEIGHTS)
    ap.add_argument("--data", type=Path, default=GROUPED)
    ap.add_argument("--splits", nargs="+", default=["val", "test"], choices=("val", "test"))
    ap.add_argument("--baseline", default="val")
    ap.add_argument("--current", default="test")
    ap.add_argument("--score-conf", type=float, default=0.01, help="поріг, з якого зберігаються всі передбачення")
    ap.add_argument("--hist-conf", type=float, default=0.10, help="нижня межа розподілу confidence (шум нижче не рахуємо)")
    ap.add_argument("--work-conf", type=float, default=0.25, help="робочий поріг з заняття 08")
    ap.add_argument("--imgsz", type=int, default=640)
    ap.add_argument("--device", default="0")
    ap.add_argument("--out", type=Path, default=HERE / "out")
    ap.add_argument("--selftest", action="store_true")
    args = ap.parse_args()
    if args.selftest:
        return selftest()
    if not args.weights.exists():
        raise SystemExit(f"немає ваг: {args.weights} — спершу заняття 08")
    if not MANIFEST.exists():
        raise SystemExit(f"немає {MANIFEST} — спершу заняття 07")
    out = args.out
    out.mkdir(parents=True, exist_ok=True)

    model = YOLO(str(args.weights))
    data = check_det_dataset(str(args.data))
    series_map = load_manifest()
    detections: list[dict] = []
    images: list[dict] = []

    for split in args.splits:
        paths = list_images(data, split)
        for i, img_path in enumerate(paths, 1):
            res = model.predict(str(img_path), conf=args.score_conf, imgsz=args.imgsz,
                                device=args.device, verbose=False)[0]
            h, w = res.orig_shape
            pb = res.boxes.xyxy.cpu().numpy() if res.boxes is not None and len(res.boxes) else np.zeros((0, 4))
            pc = res.boxes.conf.cpu().numpy() if res.boxes is not None and len(res.boxes) else np.zeros((0,))
            gt = gt_boxes(img_path, w, h)
            is_tp, gt_conf = match(pb, pc, gt)
            name = img_path.name
            series = series_map.get(name, "?")
            tp = int(((pc >= args.work_conf) & is_tp).sum())
            fp = int(((pc >= args.work_conf) & ~is_tp).sum())
            fn = int((gt_conf < args.work_conf).sum())
            feats = image_features(img_path)
            for box, c, ok in zip(pb, pc, is_tp):
                detections.append({
                    "split": split, "file": name, "series": series,
                    "conf": round(float(c), 4), "is_tp": int(bool(ok)),
                    "x1": round(float(box[0]), 1), "y1": round(float(box[1]), 1),
                    "x2": round(float(box[2]), 1), "y2": round(float(box[3]), 1),
                })
            images.append({
                "split": split, "file": name, "series": series,
                "width": feats["width"], "height": feats["height"],
                "n_gt": int(len(gt)), "n_pred": int(len(pc)),
                "max_conf": round(float(pc.max()), 4) if len(pc) else 0.0,
                "mean_conf": round(float(pc.mean()), 4) if len(pc) else 0.0,
                "n_ambig": int(((pc >= args.hist_conf) & (pc < 0.45)).sum()),
                "TP": tp, "FP": fp, "FN": fn,
                **{k: feats[k] for k in FEATURES},
            })
            if i % 20 == 0 or i == len(paths):
                print(f"  {split}: {i}/{len(paths)} кадрів")

    write_csv(out / "detections.csv", detections)
    write_csv(out / "images.csv", images)
    hist_rows, metric_rows = aggregate(detections, images, args.score_conf, args.work_conf, args.hist_conf)
    write_csv(out / "confidence_hist.csv", hist_rows)
    write_csv(out / "monitor_metrics.csv", metric_rows)
    if args.baseline in args.splits and args.current in args.splits:
        drift = drift_table(images, detections, args.baseline, args.current, args.hist_conf)
        write_csv(out / "drift_summary.csv", drift)
    else:
        drift = []

    print(f"\n{'split/group':<26}{'img':>5}{'TP':>5}{'FP':>5}{'FN':>5}{'P':>7}{'R':>7}{'F1':>7}"
          f"{'top_conf':>10}{'low_det':>9}{'empty':>7}")
    for r in metric_rows:
        if r["group"] != "all":
            continue
        print(f"{r['split']+'/'+r['group']:<26}{r['images']:>5}{r['TP']:>5}{r['FP']:>5}{r['FN']:>5}"
              f"{r['P']:>7.3f}{r['R']:>7.3f}{r['F1']:>7.3f}{r['mean_top_conf']:>10.3f}"
              f"{r['low_det_share']:>9.3f}{r['empty_frames']:>7.3f}")
    if drift:
        print(f"\nDRIFT {args.baseline} → {args.current} (PSI>0.25 — суттєвий зсув, 0.1–0.25 — помірний)")
        print(f"{'scope':<18}{'img':>5}{'conf_psi':>10}{'conf_ks':>9}{'bright_ks':>10}{'sharp_ks':>10}{'edge_ks':>9}")
        for d in drift:
            print(f"{d['scope']:<18}{d['cur_images']:>5}{d['conf_psi']:>10.3f}{d['top_conf_ks']:>9.3f}"
                  f"{d['brightness_ks']:>10.3f}{d['sharpness_ks']:>10.3f}{d['edge_density_ks']:>9.3f}")
        print(f"файли: {out / 'monitor_metrics.csv'}, {out / 'confidence_hist.csv'}, {out / 'drift_summary.csv'}")
    else:
        print(f"\nфайли: {out / 'monitor_metrics.csv'}, {out / 'confidence_hist.csv'} (без drift: немає обох split)")


if __name__ == "__main__":
    main()
