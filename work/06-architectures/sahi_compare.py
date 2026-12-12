"""Порівняння стратегій на великому вікні: full-image, SAHI, ручний тайлінг.

Приклад:
    python sahi_compare.py --image data/vhr_crop.png --slice 640 --overlap 0.2
"""
from __future__ import annotations

import argparse
import csv
import time
from pathlib import Path

import cv2
from sahi import AutoDetectionModel
from sahi.predict import get_sliced_prediction
from ultralytics import YOLO

DEFAULT_MODEL = "../05-yolo/crater_exp.pt"


def tiles_origins(length: int, tile: int, stride: int) -> list[int]:
    if length <= tile:
        return [0]
    out = list(range(0, length - tile + 1, stride))
    if out[-1] != length - tile:
        out.append(length - tile)
    return out


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--image", default="data/vhr_crop.png")
    parser.add_argument("--model", default=DEFAULT_MODEL)
    parser.add_argument("--slice", type=int, default=640)
    parser.add_argument("--overlap", type=float, default=0.2)
    parser.add_argument("--full-imgsz", type=int, default=1280)
    parser.add_argument("--manual-tile", type=int, default=1024)
    parser.add_argument("--conf", type=float, default=0.25)
    parser.add_argument("--device", default="cpu")
    parser.add_argument("--out", type=Path, default=Path("out"))
    args = parser.parse_args()

    args.out.mkdir(parents=True, exist_ok=True)
    rows = []

    # 1. Full-image
    model = YOLO(args.model)
    t0 = time.perf_counter()
    r = model(args.image, conf=args.conf, imgsz=args.full_imgsz, verbose=False, device=args.device)
    full_t = time.perf_counter() - t0
    rows.append({"strategy": "full", "detections": len(r[0].boxes), "time_s": round(full_t, 2)})
    r[0].save(filename=str(args.out / "full_overlay.jpg"))

    # 2. SAHI sliced prediction
    det = AutoDetectionModel.from_pretrained(
        model_type="ultralytics",
        model_path=args.model,
        confidence_threshold=args.conf,
        device=args.device,
    )
    t0 = time.perf_counter()
    res = get_sliced_prediction(
        args.image,
        det,
        slice_height=args.slice,
        slice_width=args.slice,
        overlap_height_ratio=args.overlap,
        overlap_width_ratio=args.overlap,
        verbose=0,
    )
    sahi_t = time.perf_counter() - t0
    rows.append({"strategy": "sahi", "detections": len(res.object_prediction_list), "time_s": round(sahi_t, 2)})
    res.export_visuals(export_dir=str(args.out / "sahi"), file_name="sahi_overlay")

    # 3. Manual tiling: той самий модель, але без злиття SAHI
    img = cv2.imread(args.image)
    h, w = img.shape[:2]
    stride = max(1, int(round(args.manual_tile * (1 - args.overlap))))
    xs = tiles_origins(w, args.manual_tile, stride)
    ys = tiles_origins(h, args.manual_tile, stride)
    t0 = time.perf_counter()
    manual_n = 0
    for yi, y0 in enumerate(ys):
        for xi, x0 in enumerate(xs):
            tile = img[y0 : y0 + args.manual_tile, x0 : x0 + args.manual_tile]
            tr = model(tile, conf=args.conf, imgsz=args.manual_tile, verbose=False, device=args.device)
            manual_n += len(tr[0].boxes)
            if yi == 0 and xi < 3:
                tr[0].save(filename=str(args.out / f"manual_tile_{xi}.jpg"))
    manual_t = time.perf_counter() - t0
    rows.append({"strategy": "manual_tiling", "detections": manual_n, "time_s": round(manual_t, 2)})

    with open(args.out / "sahi_compare.csv", "w", newline="") as f:
        wr = csv.DictWriter(f, fieldnames=["strategy", "detections", "time_s"])
        wr.writeheader()
        wr.writerows(rows)

    for row in rows:
        print(row)
    print("->", args.out / "sahi_compare.csv")


if __name__ == "__main__":
    main()
