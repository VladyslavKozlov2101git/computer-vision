"""Перевірка latency: чи стрибок yolo26s → yolo26m реальний.

Міряє ті самі моделі, що й `benchmark.py`, але додатково показує:

- внутрішній таймер Ultralytics (`preprocess` / `inference` / `postprocess`);
- фактичний розмір входу після letterbox (`model.predictor.imgsz`) і stride;
- розкид прогонів (min / медіана / max) — щоб відрізнити стрибок від шуму;
- різницю «ndarray vs шлях до файлу» — читання й декодування кадру 2500×2500
  коштує сотні мілісекунд і псує замір.

Приклад:
    python latency_check.py --image data/vhr_crop.png --imgsz 640 --runs 3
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

DEFAULT_MODELS = ["yolo26s.pt", "yolo26m.pt", "crater_exp.pt"]


def resolve_model(name: str) -> str:
    for candidate in (Path(name), Path("../05-yolo") / name):
        if candidate.exists():
            return str(candidate)
    return name


def measure(
    model_path: str, image: np.ndarray, image_path: str, imgsz: int, runs: int, warmup: int, device: str
) -> dict:
    model = YOLO(resolve_model(model_path))
    for _ in range(warmup):
        model(image, imgsz=imgsz, conf=0.25, verbose=False, device=device)

    walls, speeds, path_walls, result = [], [], [], None
    for _ in range(runs):
        t0 = time.perf_counter()
        result = model(image, imgsz=imgsz, conf=0.25, verbose=False, device=device)[0]
        walls.append((time.perf_counter() - t0) * 1000)
        speeds.append(result.speed)

    # те саме, але з шляхом до файлу: різниця — це читання й декодування кадру
    for _ in range(2):
        t0 = time.perf_counter()
        model(image_path, imgsz=imgsz, conf=0.25, verbose=False, device=device)
        path_walls.append((time.perf_counter() - t0) * 1000)

    predictor_imgsz = getattr(model.predictor, "imgsz", None)
    stride = int(model.model.stride.max()) if hasattr(model.model, "stride") else None
    return {
        "model": Path(model_path).stem,
        "params_M": round(sum(p.numel() for p in model.model.parameters()) / 1e6, 2),
        "input": "x".join(str(int(v)) for v in predictor_imgsz) if predictor_imgsz else "",
        "stride": stride,
        "wall_ms": round(float(np.median(walls)), 1),
        "wall_min_ms": round(float(np.min(walls)), 1),
        "wall_max_ms": round(float(np.max(walls)), 1),
        "path_ms": round(float(np.median(path_walls)), 1),
        "pre_ms": round(float(np.median([s["preprocess"] for s in speeds])), 1),
        "infer_ms": round(float(np.median([s["inference"] for s in speeds])), 1),
        "post_ms": round(float(np.median([s["postprocess"] for s in speeds])), 1),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--image", default="data/vhr_crop.png")
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--runs", type=int, default=3)
    parser.add_argument("--warmup", type=int, default=2)
    parser.add_argument("--models", nargs="*", default=DEFAULT_MODELS)
    parser.add_argument("--threads", type=int, default=None, help="кількість CPU-потоків torch")
    parser.add_argument("--device", default=None, help="cpu, 0, ... (типово — авто)")
    parser.add_argument("--out", type=Path, default=Path("out/latency_check.csv"))
    args = parser.parse_args()

    if args.threads:
        torch.set_num_threads(args.threads)
    device = args.device or (0 if torch.cuda.is_available() else "cpu")
    print(f"torch {torch.__version__} | threads {torch.get_num_threads()} | device {device}")

    image = cv2.imread(str(args.image))
    if image is None:
        raise SystemExit(f"не читається зображення: {args.image}")
    print(f"image {image.shape[1]}x{image.shape[0]} | {args.image}")

    rows = []
    for name in args.models:
        row = measure(name, image, str(args.image), args.imgsz, args.runs, args.warmup, device)
        rows.append(row)
        print(
            f"{row['model']:<12} params {row['params_M']:>6} M | input {row['input']:>9} | "
            f"wall {row['wall_ms']:>7} мс (min {row['wall_min_ms']}, max {row['wall_max_ms']}) | "
            f"infer {row['infer_ms']:>7} мс | pre {row['pre_ms']} + post {row['post_ms']} | "
            f"з файлу {row['path_ms']:>7} мс"
        )

    by_name = {row["model"]: row for row in rows}
    slow, fast = "yolo26m", "yolo26s"
    if slow in by_name and fast in by_name:
        k = by_name[slow]["wall_ms"] / by_name[fast]["wall_ms"]
        k_infer = by_name[slow]["infer_ms"] / max(by_name[fast]["infer_ms"], 1e-6)
        k_params = by_name[slow]["params_M"] / by_name[fast]["params_M"]
        print(f"\n{slow}/{fast}: wall ×{k:.1f}, infer ×{k_infer:.1f}, params ×{k_params:.1f}")
        if k_infer < 1.5 * k_params:
            print("Аномалії немає: latency росте приблизно як параметри.")
        elif k > 3:
            print("Стрибок реальний і не пояснюється параметрами — він у самому forward pass.")
        else:
            print("Wall-час росте швидше за infer — шукайте накладні витрати поза моделлю.")

    args.out.parent.mkdir(parents=True, exist_ok=True)
    with open(args.out, "w", newline="", encoding="utf-8") as f:
        wr = csv.DictWriter(f, fieldnames=list(rows[0]))
        wr.writeheader()
        wr.writerows(rows)
    print("->", args.out)


if __name__ == "__main__":
    main()
