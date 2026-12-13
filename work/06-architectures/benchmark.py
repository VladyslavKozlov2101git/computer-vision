"""Бенчмарк детекторів: параметри, розмір, latency, кількість детекцій.

Зображення декодується один раз і подається в модель як `ndarray`: інакше
кожен прогін додає читання й декодування файлу (для 2500×2500 PNG це ~0.4 с,
більше за саму інференцію на легких моделях).

Приклади:
    python benchmark.py --image data/vhr_crop.png --imgsz 640
    python benchmark.py --val          # mAP донавченої crater_exp.pt на valid
"""
from __future__ import annotations

import argparse
import csv
import time
from pathlib import Path

import cv2
import numpy as np
import torch
from ultralytics import YOLO

DEFAULT_MODELS = ["yolo11n.pt", "yolo26n.pt", "yolo26s.pt", "yolo26m.pt", "rtdetr-l.pt", "crater_exp.pt"]


def resolve_model(name: str) -> str:
    for candidate in (Path(name), Path("../05-yolo") / name):
        if candidate.exists():
            return str(candidate)
    return name


def benchmark(model_path: str, image: np.ndarray, imgsz: int, runs: int, warmup: int, device: str) -> dict:
    model = YOLO(resolve_model(model_path))
    for _ in range(warmup):
        model(image, imgsz=imgsz, conf=0.25, verbose=False, device=device)

    times = []
    result = None
    for _ in range(runs):
        t0 = time.perf_counter()
        result = model(image, imgsz=imgsz, conf=0.25, verbose=False, device=device)
        times.append((time.perf_counter() - t0) * 1000)

    params = sum(p.numel() for p in model.model.parameters()) / 1e6
    ckpt = Path(model.ckpt_path) if getattr(model, "ckpt_path", None) else None
    size_mb = ckpt.stat().st_size / 1e6 if ckpt and ckpt.exists() else None
    return {
        "model": Path(model_path).stem,
        "params_M": round(params, 2),
        "size_MB": round(size_mb, 1) if size_mb else "",
        "latency_ms": round(float(np.median(times)), 1),
        "latency_min_ms": round(float(np.min(times)), 1),
        "latency_max_ms": round(float(np.max(times)), 1),
        "detections": len(result[0].boxes) if result is not None else 0,
        "imgsz": imgsz,
    }


def run_val(data: str, imgsz: int, device: str) -> None:
    """Валідація crater_exp. Рядок для кожного imgsz дописується у val_metrics.csv,
    щоб можна було порівняти 640 і 1024 на одній валідації."""
    model = YOLO(resolve_model("crater_exp.pt"))
    result = model.val(
        data=data,
        imgsz=imgsz,
        conf=0.001,
        project=str(Path("out").resolve()),
        name="val_crater_exp",
        exist_ok=True,
        device=device,
        verbose=False,
    )
    row = {
        "model": "crater_exp",
        "mAP50": round(float(result.box.map50), 4),
        "mAP50_95": round(float(result.box.map), 4),
        "precision": round(float(result.box.mp), 3),
        "recall": round(float(result.box.mr), 3),
        "imgsz": imgsz,
    }
    print(f"mAP50={row['mAP50']:.4f}  mAP50-95={row['mAP50_95']:.4f}  (imgsz={imgsz})")

    out = Path("out/val_metrics.csv")
    previous = {}
    if out.exists():
        with open(out, newline="", encoding="utf-8") as f:
            for old in csv.DictReader(f):
                previous[int(old["imgsz"])] = old
    previous[imgsz] = row
    with open(out, "w", newline="", encoding="utf-8") as f:
        wr = csv.DictWriter(f, fieldnames=list(row))
        wr.writeheader()
        for key in sorted(previous):
            wr.writerow({name: previous[key].get(name, "") for name in row})
    print("->", out)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--image", default="data/vhr_crop.png")
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--runs", type=int, default=10)
    parser.add_argument("--warmup", type=int, default=3)
    parser.add_argument("--models", nargs="*", default=DEFAULT_MODELS)
    parser.add_argument("--device", default=None, help="cpu, 0, ... (типово — авто)")
    parser.add_argument("--threads", type=int, default=None, help="кількість CPU-потоків torch (фіксує замір)")
    parser.add_argument("--out", type=Path, default=Path("out/benchmark.csv"))
    parser.add_argument("--val", action="store_true", help="порахувати mAP crater_exp на valid")
    parser.add_argument("--data", default="data/craters.yaml")
    parser.add_argument("--val-imgsz", type=int, default=1024)
    args = parser.parse_args()

    if args.threads:
        torch.set_num_threads(args.threads)
    device = args.device or (0 if torch.cuda.is_available() else "cpu")
    print(f"torch {torch.__version__} | threads {torch.get_num_threads()} | device {device}")
    args.out.parent.mkdir(parents=True, exist_ok=True)

    image = cv2.imread(str(args.image))
    if image is None:
        raise SystemExit(f"не читається зображення: {args.image}")
    print(f"image {image.shape[1]}x{image.shape[0]} | {args.image}")

    rows = []
    for name in args.models:
        row = benchmark(name, image, args.imgsz, args.runs, args.warmup, device)
        rows.append(row)
        print(row)

    with open(args.out, "w", newline="") as f:
        wr = csv.DictWriter(
            f,
            fieldnames=[
                "model",
                "params_M",
                "size_MB",
                "latency_ms",
                "latency_min_ms",
                "latency_max_ms",
                "detections",
                "imgsz",
                "threads",
            ],
        )
        wr.writeheader()
        for row in rows:
            row["threads"] = torch.get_num_threads()
            wr.writerow(row)
    print("->", args.out)

    if args.val:
        run_val(args.data, args.val_imgsz, device)


if __name__ == "__main__":
    main()
