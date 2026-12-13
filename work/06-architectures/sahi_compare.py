"""Порівняння стратегій на великому вікні: full-image, SAHI, ручний тайлінг.

Якщо передати `--labels` (YOLO-розмітка для цього ж вікна), скрипт рахує не
лише кількість рамок, а й recall: скільки розмічених вирв кожна стратегія
взагалі знайшла.

Приклад:
    python sahi_compare.py --image data/vhr_crop.png --labels data/vhr_crop_labels.txt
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


def load_gt(path: Path, w: int, h: int) -> list[list[float]]:
    """YOLO-розмітка (xc, yc, bw, bh) -> піксельні рамки."""
    boxes = []
    for line in path.read_text().splitlines():
        if not line.strip():
            continue
        _, xc, yc, bw, bh = [float(v) for v in line.split()]
        boxes.append([(xc - bw / 2) * w, (yc - bh / 2) * h, (xc + bw / 2) * w, (yc + bh / 2) * h])
    return boxes


def iou_matrix(preds: list[list[float]], gts: list[list[float]]) -> list[list[float]]:
    out = []
    for px1, py1, px2, py2 in (p[:4] for p in preds):
        row = []
        for gx1, gy1, gx2, gy2 in gts:
            iw = max(0.0, min(px2, gx2) - max(px1, gx1))
            ih = max(0.0, min(py2, gy2) - max(py1, gy1))
            inter = iw * ih
            union = (px2 - px1) * (py2 - py1) + (gx2 - gx1) * (gy2 - gy1) - inter
            row.append(inter / union if union > 0 else 0.0)
        out.append(row)
    return out


def match_count(preds: list[list[float]], gts: list[list[float]], thr: float) -> int:
    """Жадібне зіставлення за спаданням confidence: одна рамка — одна вирва."""
    if not preds or not gts:
        return 0
    order = sorted(range(len(preds)), key=lambda i: preds[i][4] if len(preds[i]) > 4 else 0.0, reverse=True)
    used: set[int] = set()
    matched = 0
    m = iou_matrix(preds, gts)
    for i in order:
        best_j, best_v = -1, thr
        for j, v in enumerate(m[i]):
            if j not in used and v >= best_v:
                best_j, best_v = j, v
        if best_j >= 0:
            used.add(best_j)
            matched += 1
    return matched


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--image", default="data/vhr_crop.png")
    parser.add_argument("--labels", type=Path, default=None, help="YOLO-розмітка вікна для recall")
    parser.add_argument("--iou", type=float, default=0.3, help="поріг IoU для зіставлення з розміткою")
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
    img = cv2.imread(args.image)
    if img is None:
        raise SystemExit(f"не читається {args.image}")
    h, w = img.shape[:2]

    gts = load_gt(args.labels, w, h) if args.labels else []
    if gts:
        print(f"розмітка: {len(gts)} вирв у вікні {w}x{h}")

    rows = []

    def add_row(strategy: str, preds: list[list[float]], seconds: float) -> None:
        row = {"strategy": strategy, "detections": len(preds), "time_s": round(seconds, 2)}
        if gts:
            matched = match_count(preds, gts, args.iou)
            row.update({"gt": len(gts), "matched": matched, "recall": round(matched / len(gts), 3)})
            print(f"{strategy:<14} {len(preds):>4} рамок | recall {matched}/{len(gts)} = {matched / len(gts):.2f}")
        rows.append(row)

    # 1. Full-image
    model = YOLO(args.model)
    t0 = time.perf_counter()
    r = model(img, conf=args.conf, imgsz=args.full_imgsz, verbose=False, device=args.device)
    full_t = time.perf_counter() - t0
    full_preds = [[*xyxy, float(c)] for xyxy, c in zip(r[0].boxes.xyxy.tolist(), r[0].boxes.conf.tolist())]
    add_row("full", full_preds, full_t)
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
    sahi_preds = [
        [p.bbox.minx, p.bbox.miny, p.bbox.maxx, p.bbox.maxy, float(p.score.value)]
        for p in res.object_prediction_list
    ]
    add_row("sahi", sahi_preds, sahi_t)
    res.export_visuals(export_dir=str(args.out / "sahi"), file_name="sahi_overlay")

    # 3. Manual tiling: та сама модель, але без злиття SAHI
    stride = max(1, int(round(args.manual_tile * (1 - args.overlap))))
    xs = tiles_origins(w, args.manual_tile, stride)
    ys = tiles_origins(h, args.manual_tile, stride)
    t0 = time.perf_counter()
    manual_preds = []
    for yi, y0 in enumerate(ys):
        for xi, x0 in enumerate(xs):
            tile = img[y0 : y0 + args.manual_tile, x0 : x0 + args.manual_tile]
            tr = model(tile, conf=args.conf, imgsz=args.manual_tile, verbose=False, device=args.device)
            for xyxy, c in zip(tr[0].boxes.xyxy.tolist(), tr[0].boxes.conf.tolist()):
                manual_preds.append([xyxy[0] + x0, xyxy[1] + y0, xyxy[2] + x0, xyxy[3] + y0, float(c)])
            if yi == 0 and xi < 3:
                tr[0].save(filename=str(args.out / f"manual_tile_{xi}.jpg"))
    manual_t = time.perf_counter() - t0
    add_row("manual_tiling", manual_preds, manual_t)

    fieldnames = ["strategy", "detections", "time_s"] + (["gt", "matched", "recall"] if gts else [])
    with open(args.out / "sahi_compare.csv", "w", newline="") as f:
        wr = csv.DictWriter(f, fieldnames=fieldnames)
        wr.writeheader()
        wr.writerows(rows)

    for row in rows:
        print(row)
    print("->", args.out / "sahi_compare.csv")


if __name__ == "__main__":
    main()
