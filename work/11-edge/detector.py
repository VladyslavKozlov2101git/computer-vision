"""Детектор для борту: лише numpy + OpenCV + onnxruntime, без PyTorch і Ultralytics.

Той самий препроцесинг використовують калібрування (`export.py`), бенчмарк
(`benchmark.py`) і пайплайн заняття 12: якщо letterbox на борту відрізняється
від того, на якому міряли mAP, цифри з таблиці нічого не варті.

YOLO26 — NMS-free: граф повертає готові рамки (1, 300, 6) =
x1, y1, x2, y2, conf, class у пікселях входу 640×640, тож NMS тут немає.

Приклад:
    python detector.py --model models/int8_static.onnx --image tile.jpg
    python detector.py --selftest
"""
from __future__ import annotations

import argparse
from pathlib import Path

import cv2
import numpy as np
import onnxruntime as ort

HERE = Path(__file__).resolve().parent
PAD = 114


def letterbox(img: np.ndarray, size: int = 640) -> tuple[np.ndarray, float, tuple[int, int]]:
    """BGR HxWx3 → (1, 3, size, size) RGB float32 0…1; повертає ще масштаб і відступи."""
    h, w = img.shape[:2]
    k = min(size / h, size / w)
    nw, nh = round(w * k), round(h * k)
    if (nw, nh) != (w, h):
        img = cv2.resize(img, (nw, nh), interpolation=cv2.INTER_LINEAR)
    left, top = round((size - nw) / 2 - 0.1), round((size - nh) / 2 - 0.1)
    canvas = np.full((size, size, 3), PAD, np.uint8)
    canvas[top:top + nh, left:left + nw] = img
    blob = canvas[:, :, ::-1].transpose(2, 0, 1)[None].astype(np.float32) / 255
    return np.ascontiguousarray(blob), k, (left, top)


class Detector:
    def __init__(self, model: Path | str, threads: int = 0):
        """threads=0 — onnxruntime сам бере всі фізичні ядра."""
        so = ort.SessionOptions()
        so.intra_op_num_threads = threads
        self.session = ort.InferenceSession(str(model), so, providers=["CPUExecutionProvider"])
        inp = self.session.get_inputs()[0]
        self.input, self.size = inp.name, inp.shape[2]

    def raw(self, blob: np.ndarray) -> np.ndarray:
        return self.session.run(None, {self.input: blob})[0]

    def __call__(self, img: np.ndarray, conf: float = 0.25) -> tuple[np.ndarray, np.ndarray]:
        """Рамки xyxy у пікселях вихідного кадру + confidence, за спаданням conf."""
        blob, k, (left, top) = letterbox(img, self.size)
        out = self.raw(blob)[0]
        out = out[out[:, 4] >= conf]
        h, w = img.shape[:2]
        boxes = (out[:, :4] - [left, top, left, top]) / k
        boxes[:, [0, 2]] = boxes[:, [0, 2]].clip(0, w)
        boxes[:, [1, 3]] = boxes[:, [1, 3]].clip(0, h)
        return boxes, out[:, 4]


def selftest() -> None:
    img = np.zeros((300, 1200, 3), np.uint8)
    img[100:200, 400:800] = (255, 0, 0)                 # синій у BGR
    blob, k, (left, top) = letterbox(img)
    assert blob.shape == (1, 3, 640, 640) and blob.dtype == np.float32
    ys, xs = np.where(blob[0, 2] > 0.9)                 # канал B після BGR→RGB — останній
    box = np.array([xs.min() - left, ys.min() - top, xs.max() + 1 - left, ys.max() + 1 - top]) / k
    assert np.abs(box - [400, 100, 800, 200]).max() <= 2, box   # letterbox і назад
    assert abs(blob[0, 0, 0, 0] - PAD / 255) < 1e-6     # поля — сірі, а не чорні
    print("selftest ok")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", type=Path, default=HERE / "models" / "int8_static.onnx")
    ap.add_argument("--image", type=Path)
    ap.add_argument("--conf", type=float, default=0.25)
    ap.add_argument("--selftest", action="store_true")
    args = ap.parse_args()
    if args.selftest:
        return selftest()
    if not args.image:
        ap.error("--image обов'язковий")
    img = cv2.imread(str(args.image))
    if img is None:
        raise SystemExit(f"не читається {args.image}")
    boxes, conf = Detector(args.model)(img, args.conf)
    print(f"{args.image.name}: {len(boxes)} вирв")
    for b, c in zip(boxes, conf):
        print(f"  {c:.3f}  {b.round(1).tolist()}")


if __name__ == "__main__":
    main()
