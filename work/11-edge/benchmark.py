"""Бенчмарк «формат × розмір × latency × mAP» для варіантів із models/.

1. out/parity.csv   — чи збігаються виходи ONNX і PyTorch на 5 test-кадрах
                      (той самий тензор на вході, рамки conf ≥ 0.05).
2. out/latency.csv  — медіана і p95 чистого інференсу: CPU (onnxruntime, різна
                      кількість потоків) і GPU (PyTorch FP32/FP16, batch 1 і 16).
3. out/quality.csv  — mAP50 на val і test, mAP50-95 на test (Ultralytics), P/R/F1
                      на test при 0.25 та при порозі, обраному на val ДЛЯ ЦЬОГО
                      варіанта; ΔF1 до fp32 із 95 % інтервалом (парний bootstrap
                      за кадрами). out/quality_series.csv — F1 за серіями.
4. out/benchmark.csv — зведена таблиця.

Приклад:
    python benchmark.py                      # усе, ~10 хв на i7-13620H
    python benchmark.py --only latency --threads 1 4
    python benchmark.py --selftest
"""
from __future__ import annotations

import os
os.environ["YOLO_AUTOINSTALL"] = "false"

import argparse
import csv
import sys
import time
from pathlib import Path

import cv2
import numpy as np
import torch
from ultralytics import YOLO
from ultralytics.data.utils import check_det_dataset

from detector import Detector, letterbox

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "08-finetune"))
from evaluate import GROUPED, THRESHOLDS, gt_boxes, iou_matrix, list_images, match, prf  # noqa: E402

MANIFEST = HERE.parent / "07-data" / "out" / "manifest_split.csv"
WEIGHTS = HERE.parent / "08-finetune" / "runs" / "grouped_C_s0" / "weights" / "best.pt"
VARIANTS = ["fp32", "fp16", "int8_dynamic", "int8_dynamic_u8", "int8_full", "int8_static"]
OUT = HERE / "out"


def write_csv(path: Path, rows: list[dict]) -> None:
    path.parent.mkdir(exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)


def torch_model(device: str = "cpu", half: bool = False) -> torch.nn.Module:
    m = YOLO(str(WEIGHTS)).model.fuse().eval().to(device)
    return m.half() if half else m.float()


# ---------- 1. Збіг виходів ----------

def compare(ref: np.ndarray, cur: np.ndarray, floor: float = 0.05) -> tuple[int, int, float, float]:
    """(рамок у ref, знайдено в cur, макс |Δconf|, макс |Δрамки| у px) для рядків conf ≥ floor.

    Порядок рядків після TopK може змінитися, тому пари шукаємо за IoU ≥ 0.5.
    """
    a, b = ref[ref[:, 4] >= floor], cur[cur[:, 4] >= floor / 2]
    if not len(a) or not len(b):
        return len(a), 0, float("nan"), float("nan")
    iou = iou_matrix(a[:, :4], b[:, :4])
    j = iou.argmax(1)
    ok = iou.max(1) >= 0.5
    if not ok.any():
        return len(a), 0, float("nan"), float("nan")
    d = np.abs(a[ok] - b[j[ok]])
    return len(a), int(ok.sum()), float(d[:, 4].max()), float(d[:, :4].max())


def parity(images: list[Path]) -> None:
    model, rows = torch_model(), []
    blobs = [letterbox(cv2.imread(str(p)))[0] for p in images[:5]]
    with torch.inference_mode():
        ref = [model(torch.from_numpy(b))[0][0].numpy() for b in blobs]
    for v in VARIANTS:
        det = Detector(HERE / "models" / f"{v}.onnx")
        res = [compare(r, det.raw(b)[0]) for r, b in zip(ref, blobs)]
        found = sum(r[1] for r in res)
        rows.append({"variant": v, "ref_boxes": sum(r[0] for r in res), "matched": found,
                     "max_d_conf": f"{np.nanmax([r[2] for r in res]):.2g}" if found else "",
                     "max_d_box_px": f"{np.nanmax([r[3] for r in res]):.2g}" if found else ""})
        print("parity", rows[-1])
    write_csv(OUT / "parity.csv", rows)


# ---------- 2. Latency ----------

def timeit(fn, runs: int, warmup: int) -> tuple[float, float]:
    for _ in range(warmup):
        fn()
    t = []
    for _ in range(runs):
        t0 = time.perf_counter()
        fn()
        t.append((time.perf_counter() - t0) * 1000)
    return float(np.median(t)), float(np.percentile(t, 95))


def latency(images: list[Path], threads: list[int], runs: int) -> None:
    blob, rows = letterbox(cv2.imread(str(images[0])))[0], []

    def add(variant, device, setting, batch, med, p95):
        rows.append({"variant": variant, "device": device, "setting": setting, "batch": batch,
                     "median_ms": round(med, 2), "p95_ms": round(p95, 2), "img_per_s": round(1000 * batch / med, 1)})
        print("latency", rows[-1])

    for t in threads:
        for v in VARIANTS:
            det = Detector(HERE / "models" / f"{v}.onnx", threads=t)
            add(v, "cpu", f"threads={t}", 1, *timeit(lambda: det.raw(blob), runs, 10))
    if torch.cuda.is_available():
        for half in (False, True):
            model = torch_model("cuda", half)
            for batch in (1, 16):
                x = torch.from_numpy(np.repeat(blob, batch, 0)).cuda()
                x = x.half() if half else x

                def step():
                    model(x)
                    torch.cuda.synchronize()     # без цього міряється лише постановка в чергу
                with torch.inference_mode():
                    add("pt_fp16" if half else "pt_fp32", "cuda", torch.cuda.get_device_name(0), batch,
                        *timeit(step, runs, 30))
    write_csv(OUT / "latency.csv", rows)


# ---------- 3. Якість ----------

def collect(predict, images: list[Path]) -> list[tuple[np.ndarray, np.ndarray, np.ndarray]]:
    """По кадру: (conf передбачень, is_tp, conf, з якою знайдено кожну GT)."""
    out = []
    for p in images:
        img = cv2.imread(str(p))
        boxes, conf = predict(img)
        is_tp, gt_conf = match(boxes, conf, gt_boxes(p, img.shape[1], img.shape[0]))
        out.append((conf, is_tp, gt_conf))
    return out


def counts(frames: list, t: float) -> np.ndarray:
    """TP, FP, FN по кадрах при порозі t."""
    return np.array([[((c >= t) & tp).sum(), ((c >= t) & ~tp).sum(), (g < t).sum()] for c, tp, g in frames])


def f1_of(c: np.ndarray) -> float:
    return prf(*c.sum(0))[2]


def bootstrap(a: np.ndarray, b: np.ndarray, n: int = 2000) -> tuple[float, float]:
    """95 % інтервал F1(b) − F1(a): кадри вибираються парно, тими самими індексами."""
    rng = np.random.default_rng(0)
    d = []
    for _ in range(n):
        i = rng.integers(len(a), size=len(a))
        d.append(f1_of(b[i]) - f1_of(a[i]))
    return float(np.percentile(d, 2.5)), float(np.percentile(d, 97.5))


def quality(val: list[Path], test: list[Path]) -> None:
    rows, by_series, base = [], [], None
    series_of = {r["file"]: r["series"] for r in csv.DictReader(MANIFEST.open(encoding="utf-8"))}
    series = np.array([series_of[p.name] for p in test])
    for v in VARIANTS:
        path = HERE / "models" / f"{v}.onnx"
        det = Detector(path)
        run = lambda img: det(img, conf=0.001)
        fv, ft = collect(run, val), collect(run, test)
        best = max(THRESHOLDS, key=lambda t: f1_of(counts(fv, t)))
        c25, cb = counts(ft, 0.25), counts(ft, best)
        base = cb if base is None else base
        lo, hi = bootstrap(base, cb)
        ap = {s: YOLO(str(path), task="detect").val(
            data=str(GROUPED), split=s, imgsz=640, conf=0.001, batch=1, device="cpu", plots=False, verbose=False,
            workers=0, project=str(HERE / "runs"), name=v, exist_ok=True).box for s in ("val", "test")}
        p, rec, f1 = prf(*cb.sum(0))
        by_series += [{"variant": v, "series": s, "images": int((series == s).sum()), "conf": best,
                       "boxes": int(cb[series == s][:, [0, 2]].sum()), "F1": round(f1_of(cb[series == s]), 3)}
                      for s in sorted(set(series))]
        rows.append({"variant": v, "val_mAP50": round(float(ap["val"].map50), 3),
                     "mAP50": round(float(ap["test"].map50), 3), "mAP50-95": round(float(ap["test"].map), 3),
                     "F1@0.25": round(f1_of(c25), 3), "conf_val": best, "P": round(p, 3), "R": round(rec, 3),
                     "F1": round(f1, 3), "dF1": round(f1 - f1_of(base), 3), "dF1_lo": round(lo, 3), "dF1_hi": round(hi, 3)})
        print("quality", rows[-1])
    write_csv(OUT / "quality.csv", rows)
    write_csv(OUT / "quality_series.csv", by_series)


# ---------- 4. Зведення ----------

def summary() -> None:
    read = lambda n: list(csv.DictReader((OUT / n).open(encoding="utf-8")))
    size = {r["variant"]: r["size_mb"] for r in read("models.csv")}
    qual = {r["variant"]: r for r in read("quality.csv")}
    lat = [r for r in read("latency.csv") if r["device"] == "cpu"]
    rows = []
    for v in VARIANTS:
        row = {"variant": v, "size_mb": size[v]}
        row |= {f"ms_{r['setting']}": r["median_ms"] for r in lat if r["variant"] == v}
        row |= {k: qual[v][k] for k in ("val_mAP50", "mAP50", "mAP50-95", "conf_val", "F1")}
        rows.append(row)
    write_csv(OUT / "benchmark.csv", rows)
    print("\n" + " ".join(f"{k:>15}" for k in rows[0]))
    for r in rows:
        print(" ".join(f"{x:>15}" for x in r.values()))


def selftest() -> None:
    a = np.array([[0, 0, 10, 10, .9, 0], [20, 20, 30, 30, .5, 0], [0, 0, 5, 5, .01, 0]])
    b = a[[1, 0, 2]] + np.array([0, 0, 0, .5, .1, 0])          # інший порядок + відомий зсув
    n, found, dc, db = compare(a, b)
    assert (n, found) == (2, 2) and abs(dc - .1) < 1e-9 and abs(db - .5) < 1e-9
    assert compare(a, a * 0)[1] == 0                           # усі conf = 0 — нічого не знайдено
    frames = [(np.array([.9, .3]), np.array([True, False]), np.array([.9, 0.]))]
    assert counts(frames, .25).tolist() == [[1, 1, 1]] and counts(frames, .5).tolist() == [[1, 0, 1]]
    c = counts(frames * 4, .25)
    assert bootstrap(c, c, 50) == (0.0, 0.0)
    print("selftest ok")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--only", choices=("parity", "latency", "quality", "summary"))
    ap.add_argument("--threads", type=int, nargs="+", default=[1, 6])
    ap.add_argument("--runs", type=int, default=100)
    ap.add_argument("--selftest", action="store_true")
    args = ap.parse_args()
    if args.selftest:
        return selftest()
    missing = [v for v in VARIANTS if not (HERE / "models" / f"{v}.onnx").exists()]
    if missing:
        raise SystemExit(f"немає {missing} — спершу `python export.py`")
    data = check_det_dataset(str(GROUPED))
    val, test = list_images(data, "val"), list_images(data, "test")
    todo = [args.only] if args.only else ["parity", "latency", "quality", "summary"]
    if "parity" in todo:
        parity(test)
    if "latency" in todo:
        latency(test, args.threads, args.runs)
    if "quality" in todo:
        quality(val, test)
    if "summary" in todo:
        summary()


if __name__ == "__main__":
    main()
