"""Експорт детектора заняття 08: .pt → ONNX FP32/FP16 і чотири варіанти INT8.

    fp32            еталон, експорт Ultralytics (opset 17, вхід 1×3×640×640)
    fp16            ті самі ваги у половинній точності
    int8_dynamic    quantize_dynamic, ваги QInt8 — «рецепт з інтернету»
    int8_dynamic_u8 те саме, ваги QUInt8
    int8_full       статична, калібрована, квантовано ВЕСЬ граф разом із декодуванням
    int8_static     статична, калібрована, декодування голови лишено у FP32

Калібрування — лише на train: val потрібен для порогу, test — для звіту.

Приклад:
    python export.py                 # models/*.onnx + out/models.csv
    python export.py --calib 200
"""
from __future__ import annotations

import os
os.environ["YOLO_AUTOINSTALL"] = "false"   # інакше Ultralytics на машині з CUDA сам ставить onnxruntime-gpu

import argparse
import csv
import shutil
import time
from collections import Counter
from pathlib import Path

import cv2
import numpy as np
import onnx
from onnxruntime.quantization import (CalibrationDataReader, QuantFormat, QuantType,
                                      quantize_dynamic, quantize_static)
from onnxruntime.quantization.shape_inference import quant_pre_process
from ultralytics import YOLO

from detector import letterbox

HERE = Path(__file__).resolve().parent
WEIGHTS = HERE.parent / "08-finetune" / "runs" / "grouped_C_s0" / "weights" / "best.pt"
TRAIN = HERE.parent / "07-data" / "data" / "grouped" / "train" / "images"
MODELS = HERE / "models"


class Tiles(CalibrationDataReader):
    """Подає калібрувальнику справжні train-кадри з тим самим letterbox, що й на борту."""

    def __init__(self, n: int, seed: int = 0):
        files = sorted(TRAIN.iterdir())
        pick = np.random.default_rng(seed).choice(len(files), min(n, len(files)), replace=False)
        self.it = iter([files[i] for i in pick])

    def get_next(self) -> dict | None:
        path = next(self.it, None)
        return None if path is None else {"images": letterbox(cv2.imread(str(path)))[0]}


def decode_nodes(model: onnx.ModelProto) -> list[str]:
    """Вузли декодування останнього модуля (Detect): Concat, Sub, TopK, GatherElements…

    Їхні імена — `/model.N/Op`, без вкладених підмодулів; згортки голови мають
    вигляд `/model.N/one2one_cv2.0/…/Conv` і квантуються як усі інші.
    """
    last = max(int(n.name.split("/")[1].split(".")[1]) for n in model.graph.node
               if n.name.startswith("/model."))
    return [n.name for n in model.graph.node
            if n.name.startswith(f"/model.{last}/") and n.name.count("/") == 2]


def export_float(weights: Path) -> None:
    src = MODELS / "best.pt"               # копія: Ultralytics кладе .onnx поруч із вагами
    shutil.copy(weights, src)
    for name, half in (("fp32", False), ("fp16", True)):
        path = YOLO(str(src)).export(format="onnx", imgsz=640, opset=17, simplify=True,
                                     half=half, device="cpu")
        shutil.move(path, MODELS / f"{name}.onnx")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--weights", type=Path, default=WEIGHTS)
    ap.add_argument("--calib", type=int, default=100, help="скільки train-кадрів на калібрування")
    args = ap.parse_args()
    if not args.weights.exists():
        raise SystemExit(f"немає ваг: {args.weights} — спершу заняття 08")
    MODELS.mkdir(exist_ok=True)
    export_float(args.weights)

    pre = str(MODELS / "_pre.onnx")        # shape inference + злиття: вимога квантизатора
    quant_pre_process(str(MODELS / "fp32.onnx"), pre, skip_symbolic_shape=True)
    static = dict(quant_format=QuantFormat.QDQ, per_channel=True,
                  activation_type=QuantType.QUInt8, weight_type=QuantType.QInt8)
    skip = decode_nodes(onnx.load(pre))
    print(f"декодування у FP32 ({len(skip)} вузлів): {', '.join(s.split('/')[-1] for s in skip)}")
    jobs = {
        "int8_dynamic": lambda out: quantize_dynamic(pre, out, weight_type=QuantType.QInt8),
        "int8_dynamic_u8": lambda out: quantize_dynamic(pre, out, weight_type=QuantType.QUInt8),
        "int8_full": lambda out: quantize_static(pre, out, Tiles(args.calib), **static),
        "int8_static": lambda out: quantize_static(pre, out, Tiles(args.calib), nodes_to_exclude=skip, **static),
    }
    for name, job in jobs.items():
        t0 = time.perf_counter()
        job(str(MODELS / f"{name}.onnx"))
        print(f"{name}: {time.perf_counter() - t0:.0f} с")
    Path(pre).unlink()

    rows = [{"variant": "pt", "size_mb": round(args.weights.stat().st_size / 1e6, 2), "nodes": "", "top_ops": ""}]
    for name in ("fp32", "fp16", *jobs):
        path = MODELS / f"{name}.onnx"
        ops = Counter(n.op_type for n in onnx.load(path).graph.node)
        rows.append({"variant": name, "size_mb": round(path.stat().st_size / 1e6, 2), "nodes": sum(ops.values()),
                     "top_ops": " ".join(f"{k}:{v}" for k, v in ops.most_common(4))})
    out = HERE / "out" / "models.csv"
    out.parent.mkdir(exist_ok=True)
    with out.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    for r in rows:
        print(f"{r['variant']:<16}{r['size_mb']:>7.2f} МБ  {r['top_ops']}")


if __name__ == "__main__":
    main()
