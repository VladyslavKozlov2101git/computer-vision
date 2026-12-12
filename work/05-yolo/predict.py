"""CLI-запуск YOLO на зображенні або відео.

Приклади:
    python predict.py --source data/images
    python predict.py --source data/clip.mp4 --model yolo26n.pt --conf 0.25
    python predict.py --source ../01-images/data/tiles/crater --model yolo26m.pt
"""
from __future__ import annotations

import argparse
from pathlib import Path

from ultralytics import YOLO


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", required=True, help="файл, тека або glob")
    parser.add_argument("--model", default="yolo26n.pt")
    parser.add_argument("--conf", type=float, default=0.25)
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--out", type=Path, default=Path("out/predict"))
    parser.add_argument("--device", default=None, help="cpu, 0, ... (типово — авто)")
    args = parser.parse_args()

    model = YOLO(args.model)
    results = model.predict(
        source=args.source,
        conf=args.conf,
        imgsz=args.imgsz,
        save=True,
        project=str(args.out.parent.resolve()),
        name=args.out.name,
        exist_ok=True,
        device=args.device,
        verbose=True,
    )
    print(f"готово: {args.out}")
    for r in results:
        print(Path(r.path).name, "detections:", len(r.boxes))


if __name__ == "__main__":
    main()
