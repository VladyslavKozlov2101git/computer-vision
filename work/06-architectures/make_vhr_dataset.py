"""Нарізка геоприв'язаного знімка на YOLO-датасет + конвертація рамок із GeoPackage.

Навіщо: валідація в `benchmark.py --val` зараз іде на `04-transfer/data/roboflow_raw`
(старі знімки Roboflow). Щоб міряти mAP на актуальному полігоні, потрібні плитки
2025-го знімка з розміткою в YOLO-форматі.

Джерело рамок — будь-який шар GeoPackage у EPSG:3857 (наприклад, виправлений
у QGIS шар вирв). Скрипт читає `.pgw` (світовий файл) сцени, переводить
координати в пікселі й ріже все разом на плитки.

Приклади:
    # пре-розмітка з існуючого шару (перевірити перед використанням як val!)
    python make_vhr_dataset.py --image "../KupianskData/set2/location_55.png" ^
        --gpkg "%USERPROFILE%/Documents/CratersObjects.gpkg" ^
        --layer location_55_craters --out data/vhr_2025_prelabels

    # чистий набір під ручну розмітку (порожні .txt, лише плитки)
    python make_vhr_dataset.py --image "../KupianskData/set2/location_55.png" ^
        --out data/vhr_2025
"""
from __future__ import annotations

import argparse
import csv
import sqlite3
import struct
from pathlib import Path

import cv2
import numpy as np


def read_pgw(path: Path) -> tuple[float, float, float, float]:
    """Світовий файл .pgw -> (A, F, x0, y0): розмір пікселя та центр лівого верхнього."""
    vals = [float(v) for v in path.read_text().split()]
    if len(vals) < 6:
        raise SystemExit(f"{path}: очікую 6 чисел, маю {len(vals)}")
    a, _, _, f, cx, cy = vals[:6]
    if a <= 0 or f >= 0:
        raise SystemExit(f"{path}: неочікувані масштаби A={a}, F={f}")
    return a, f, cx, cy


def gpkg_boxes(gpkg: Path, layer: str, min_conf: float = 0.0) -> list[tuple[float, float, float, float]]:
    """Рамки з GeoPackage у координатах шару: (x1, y1, x2, y2)."""
    con = sqlite3.connect(f"file:{gpkg}?mode=ro", uri=True)
    try:
        columns = [r[1] for r in con.execute(f'pragma table_info("{layer}")')]
        where = f'where confidence >= {min_conf}' if "confidence" in columns else ""
        blobs = [r[0] for r in con.execute(f'select geom from "{layer}" {where}')]
    finally:
        con.close()

    boxes = []
    for blob in blobs:
        off = 40  # magic + version + flags + srs_id + envelope
        fmt = "<" if blob[off] == 1 else ">"
        gtype = struct.unpack(fmt + "I", blob[off + 1 : off + 5])[0] & 0xFF
        if gtype == 3:  # polygon
            npts = struct.unpack(fmt + "I", blob[off + 9 : off + 13])[0]
            pts = [
                struct.unpack(fmt + "2d", blob[off + 13 + 16 * i : off + 13 + 16 * (i + 1)])
                for i in range(npts)
            ]
        elif gtype == 1:  # point
            pts = [struct.unpack(fmt + "2d", blob[off + 5 : off + 21])]
        else:
            continue
        xs = [p[0] for p in pts]
        ys = [p[1] for p in pts]
        boxes.append((min(xs), min(ys), max(xs), max(ys)))
    return boxes


def to_pixels(boxes, a: float, f: float, cx: float, cy: float):
    """Геокоординати -> пікселі. F у .pgw від'ємний, тому межі y нормалізуємо."""
    out = []
    for x1, y1, x2, y2 in boxes:
        px1, px2 = sorted(((x1 - cx) / a, (x2 - cx) / a))
        py1, py2 = sorted(((y1 - cy) / f, (y2 - cy) / f))
        out.append((px1, py1, px2, py2))
    return out


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--image", type=Path, required=True, help="сцена (png/jpg) зі світовим файлом .pgw")
    parser.add_argument("--pgw", type=Path, default=None, help="типово <image>.pgw")
    parser.add_argument("--gpkg", type=Path, default=None, help="GeoPackage з рамками (без нього — порожні labels)")
    parser.add_argument("--layer", default=None, help="назва шару; типово перший у gpkg")
    parser.add_argument("--min-conf", type=float, default=0.0, help="відсікти рамки з confidence < N")
    parser.add_argument("--tile", type=int, default=640)
    parser.add_argument("--overlap", type=float, default=0.2)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--name", default=None, help="префікс плиток; типово ім'я сцени")
    args = parser.parse_args()

    img = cv2.imread(str(args.image))
    if img is None:
        raise SystemExit(f"не читається {args.image}")
    h, w = img.shape[:2]

    boxes_px = []
    if args.gpkg:
        layer = args.layer
        if layer is None:
            con = sqlite3.connect(f"file:{args.gpkg}?mode=ro", uri=True)
            layer = con.execute("select table_name from gpkg_contents limit 1").fetchone()[0]
            con.close()
        a, f, cx, cy = read_pgw(args.pgw or args.image.with_suffix(".pgw"))
        boxes_px = to_pixels(gpkg_boxes(args.gpkg, layer, args.min_conf), a, f, cx, cy)
        print(f"{args.gpkg.name}:{layer} -> {len(boxes_px)} рамок")

    step = int(round(args.tile * (1 - args.overlap)))
    name = args.name or args.image.stem
    images_dir = args.out / "images"
    labels_dir = args.out / "labels"
    images_dir.mkdir(parents=True, exist_ok=True)
    labels_dir.mkdir(parents=True, exist_ok=True)

    rows = []
    kept_tiles = kept_boxes = 0
    for y0 in range(0, max(h - step, 1), step):
        for x0 in range(0, max(w - step, 1), step):
            x1, y1 = min(x0 + args.tile, w), min(y0 + args.tile, h)
            tile = img[y0:y1, x0:x1]
            th, tw = tile.shape[:2]
            if th < args.tile // 2 or tw < args.tile // 2:
                continue

            lines = []
            for bx1, by1, bx2, by2 in boxes_px:
                # центр рамки має потрапити в плитку, тоді координати обрізаємо по краю
                ccx, ccy = (bx1 + bx2) / 2, (by1 + by2) / 2
                if not (x0 <= ccx < x1 and y0 <= ccy < y1):
                    continue
                nx1, ny1 = max(bx1 - x0, 0), max(by1 - y0, 0)
                nx2, ny2 = min(bx2 - x0, tw), min(by2 - y0, th)
                if nx2 - nx1 < 2 or ny2 - ny1 < 2:
                    continue
                lines.append(
                    "0 {:.6f} {:.6f} {:.6f} {:.6f}".format(
                        ((nx1 + nx2) / 2) / tw, ((ny1 + ny2) / 2) / th, (nx2 - nx1) / tw, (ny2 - ny1) / th
                    )
                )

            stem = f"{name}_r{y0:05d}_c{x0:05d}"
            cv2.imwrite(str(images_dir / f"{stem}.jpg"), tile, [cv2.IMWRITE_JPEG_QUALITY, 95])
            (labels_dir / f"{stem}.txt").write_text("\n".join(lines))
            rows.append({"tile": stem, "objects": len(lines), "x0": x0, "y0": y0})
            kept_tiles += 1
            kept_boxes += len(lines)

    yaml = args.out / "dataset.yaml"
    yaml.write_text(
        f"path: {args.out.resolve().as_posix()}\n"
        "train: images\n"
        "val: images\n"
        "names:\n"
        "  0: Kupiansk_Craters\n",
        encoding="utf-8",
    )
    with open(args.out / "tiles.csv", "w", newline="", encoding="utf-8") as f:
        wr = csv.DictWriter(f, fieldnames=["tile", "objects", "x0", "y0"])
        wr.writeheader()
        wr.writerows(rows)

    print(f"плиток {kept_tiles}, рамок {kept_boxes}, сцена {w}x{h}")
    print(f"-> {args.out} (dataset.yaml, tiles.csv)")


if __name__ == "__main__":
    main()
