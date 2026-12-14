"""Fine-tuning YOLO26-n на вирвах: три режими й два розбиття.

Режими:
    A — з нуля (архітектура yolo26n.yaml, без ваг);
    B — COCO-ваги, заморожені перші 10 шарів (backbone);
    C — COCO-ваги, донавчання всієї мережі.

Дані:
    grouped — grouped split із заняття 07 (`../07-data/data/grouped`), без витоку;
    rf      — випадковий split Roboflow, у якому 20 valid/test-зображень
              перекриваються з train.

Важливо: при `optimizer=auto` Ultralytics ігнорує `lr0` і сам бере AdamW з
lr≈0.002. Тут оптимізатор задано явно, тому `--lr0` справді діє.

Приклад:
    python train.py --mode C --data grouped
    python train.py --mode C --data rf
    python train.py --mode C --data grouped --seed 1 --epochs 50
"""
from __future__ import annotations

import argparse
from pathlib import Path

from ultralytics import YOLO

HERE = Path(__file__).resolve().parent
DATA = {
    "grouped": HERE.parent / "07-data" / "data" / "grouped" / "data.yaml",
    "rf": HERE.parent / "06-architectures" / "data" / "craters.yaml",
}
WEIGHTS = HERE.parent / "05-yolo" / "yolo26n.pt"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices="ABC", default="C")
    ap.add_argument("--data", choices=DATA, default="grouped")
    ap.add_argument("--epochs", type=int, default=50)
    ap.add_argument("--imgsz", type=int, default=640)
    ap.add_argument("--batch", type=int, default=16)
    ap.add_argument("--lr0", type=float, default=0.001)
    ap.add_argument("--seed", type=int, default=0)
    ap.add_argument("--device", default="0", help="'0' — перша GPU, 'cpu' — процесор")
    args = ap.parse_args()

    data = DATA[args.data]
    if not data.exists():
        raise SystemExit(f"{data}: немає — спершу заняття 07 (`python grouped_split.py`)")

    if args.mode == "A":
        model, extra = YOLO("yolo26n.yaml"), {"pretrained": False}
    else:
        model, extra = YOLO(str(WEIGHTS)), {"freeze": 10} if args.mode == "B" else {}

    model.train(
        data=str(data), epochs=args.epochs, imgsz=args.imgsz, batch=args.batch,
        optimizer="AdamW", lr0=args.lr0, seed=args.seed, deterministic=True,
        # cache="ram" на 16 ГБ RAM падає: на Windows кожен worker отримує копію кешу
        device=args.device, workers=2, plots=True,
        project=str(HERE / "runs"),   # абсолютний шлях: інакше Ultralytics кладе в runs/detect/runs
        name=f"{args.data}_{args.mode}_s{args.seed}", exist_ok=True,
        **extra,
    )


if __name__ == "__main__":
    main()
