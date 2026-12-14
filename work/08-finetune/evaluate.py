"""Чесна оцінка детектора: mAP, таблиця порогів P/R/F1 і список помилок.

Чому не `model.val(conf=c)` у циклі: `r.box.mp` / `r.box.mr` в Ultralytics —
це P і R у точці максимального F1 на PR-кривій, а не при заданому `conf`.
Тут передбачення беруться один раз (conf=0.001), зіставляються з розміткою
жадібно за спаданням confidence при IoU ≥ 0.5, і P/R/F1 рахуються для
кожного порогу окремо.

Поріг обирайте на valid, а звітуйте на test з **тим самим** порогом:
    python evaluate.py --weights runs/grouped_C_s0/weights/best.pt --split val
    python evaluate.py --weights runs/grouped_C_s0/weights/best.pt --split test --conf 0.35

Виходи (у out/, префікс --name):
    <name>_metrics.csv     mAP50, mAP50-95 від Ultralytics + обраний поріг
    <name>_thresholds.csv  conf, TP, FP, FN, P, R, F1
    <name>_errors.csv      FP і FN при обраному порозі: рамка, ефективний розмір, межа кадру
"""
from __future__ import annotations

import argparse
import csv
from pathlib import Path

import numpy as np
from ultralytics import YOLO
from ultralytics.data.utils import IMG_FORMATS, check_det_dataset, img2label_paths

HERE = Path(__file__).resolve().parent
GROUPED = HERE.parent / "07-data" / "data" / "grouped" / "data.yaml"
THRESHOLDS = [round(x, 2) for x in np.arange(0.05, 0.95, 0.05)]
BORDER = 0.02   # рамка ближче 2 % від краю кадру — «на межі»


def list_images(data: dict, split: str) -> list[Path]:
    src = data[split]
    out = []
    for s in src if isinstance(src, list) else [src]:
        s = Path(s)
        if s.is_dir():
            out += sorted(p for p in s.rglob("*") if p.suffix[1:].lower() in IMG_FORMATS)
        else:
            out += [Path(l.strip()) for l in s.read_text().splitlines() if l.strip()]
    return out


def gt_boxes(img: Path, w: int, h: int) -> np.ndarray:
    label = Path(img2label_paths([str(img)])[0])
    rows = [list(map(float, l.split())) for l in label.read_text().splitlines() if l.strip()] \
        if label.exists() else []
    out = [[(cx - bw / 2) * w, (cy - bh / 2) * h, (cx + bw / 2) * w, (cy + bh / 2) * h]
           for _, cx, cy, bw, bh in rows]
    return np.array(out, dtype=float).reshape(-1, 4)


def iou_matrix(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    tl = np.maximum(a[:, None, :2], b[None, :, :2])
    br = np.minimum(a[:, None, 2:], b[None, :, 2:])
    inter = np.prod(np.clip(br - tl, 0, None), axis=2)
    area = lambda x: (x[:, 2] - x[:, 0]) * (x[:, 3] - x[:, 1])
    return inter / (area(a)[:, None] + area(b)[None, :] - inter + 1e-9)


def match(pred: np.ndarray, conf: np.ndarray, gt: np.ndarray, thr: float = 0.5) -> tuple[np.ndarray, np.ndarray]:
    """Жадібно за спаданням conf: одна розмічена вирва — максимум одне TP.

    Повертає (is_tp для кожного передбачення, matched_conf для кожної GT:
    confidence передбачення, що її знайшло, або 0).
    """
    order = np.argsort(-conf)
    is_tp = np.zeros(len(pred), bool)
    gt_conf = np.zeros(len(gt))
    if len(pred) and len(gt):
        ious = iou_matrix(pred, gt)
        for i in order:
            free = np.where(gt_conf == 0, ious[i], -1)
            j = int(np.argmax(free))
            if free[j] >= thr:
                is_tp[i], gt_conf[j] = True, conf[i]
    return is_tp, gt_conf


def prf(tp: int, fp: int, fn: int) -> tuple[float, float, float]:
    p = tp / (tp + fp) if tp + fp else 0.0
    r = tp / (tp + fn) if tp + fn else 0.0
    return p, r, 2 * p * r / (p + r) if p + r else 0.0


def at_threshold(pred_conf: np.ndarray, pred_tp: np.ndarray, gt_conf: np.ndarray, t: float) -> dict:
    """Жадібне зіставлення йде від найвпевненіших, тож відкидання передбачень
    нижче t не змінює решти пар: TP при порозі t — це TP з conf ≥ t."""
    tp = int(((pred_conf >= t) & pred_tp).sum())
    fp = int(((pred_conf >= t) & ~pred_tp).sum())
    fn = int((gt_conf < t).sum())      # gt_conf = 0 — вирву не знайшло жодне передбачення
    p, r, f1 = prf(tp, fp, fn)
    return {"conf": t, "TP": tp, "FP": fp, "FN": fn, "P": round(p, 3), "R": round(r, 3), "F1": round(f1, 3)}


def selfcheck() -> None:
    gt = np.array([[0, 0, 10, 10], [20, 20, 30, 30]], float)
    pred = np.array([[0, 0, 10, 10], [1, 1, 10, 10], [50, 50, 60, 60], [20, 20, 29, 29]], float)
    conf = np.array([0.9, 0.8, 0.7, 0.3])
    is_tp, gt_conf = match(pred, conf, gt)
    assert is_tp.tolist() == [True, False, False, True], is_tp    # дубль рамки — FP
    assert gt_conf.tolist() == [0.9, 0.3], gt_conf
    row = at_threshold(conf, is_tp, gt_conf, 0.5)
    assert (row["TP"], row["FP"], row["FN"]) == (1, 2, 1), row
    print("selfcheck ok")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--weights", type=Path)
    ap.add_argument("--selftest", action="store_true", help="перевірити логіку зіставлення й вийти")
    ap.add_argument("--data", type=Path, default=GROUPED)
    ap.add_argument("--split", default="val", help="ключ data.yaml: val або test")
    ap.add_argument("--conf", type=float, help="робочий поріг; без нього — найкращий F1 на цьому split")
    ap.add_argument("--imgsz", type=int, default=640)
    ap.add_argument("--name", help="префікс файлів у out/; за замовчуванням <run>_<split>")
    ap.add_argument("--device", default="0")
    args = ap.parse_args()
    if args.selftest:
        return selfcheck()
    if not args.weights:
        ap.error("--weights обов'язковий")
    name = args.name or f"{args.weights.parent.parent.name}_{args.split}"
    out = HERE / "out"
    out.mkdir(exist_ok=True)

    model = YOLO(str(args.weights))
    r = model.val(data=str(args.data), split=args.split, imgsz=args.imgsz, conf=0.001,
                  device=args.device, plots=False, verbose=False,
                  project=str(HERE / "runs" / "val"), name=name, exist_ok=True)

    preds, gts = [], []          # (conf, is_tp) / (matched_conf)
    errors_src = []
    images = list_images(check_det_dataset(str(args.data)), args.split)
    for img in images:   # по одному: список шляхів Ultralytics вантажить у RAM увесь одразу
        res = model.predict(str(img), conf=0.001, imgsz=args.imgsz, device=args.device, verbose=False)[0]
        h, w = res.orig_shape
        pb = res.boxes.xyxy.cpu().numpy()
        pc = res.boxes.conf.cpu().numpy()
        gt = gt_boxes(Path(res.path), w, h)
        is_tp, gt_conf = match(pb, pc, gt)
        preds += list(zip(pc, is_tp))
        gts += list(gt_conf)
        errors_src.append((Path(res.path).name, w, h, pb, pc, is_tp, gt, gt_conf))

    pc_all = np.array([c for c, _ in preds])
    tp_all = np.array([t for _, t in preds], bool)
    gc_all = np.array(gts)
    table = [at_threshold(pc_all, tp_all, gc_all, t) for t in THRESHOLDS]
    conf = args.conf if args.conf is not None else max(table, key=lambda row: row["F1"])["conf"]
    at = at_threshold(pc_all, tp_all, gc_all, conf)

    errors = []
    for fname, w, h, pb, pc, is_tp, gt, gt_conf in errors_src:
        k = args.imgsz / max(w, h)
        def row(kind, box, c):
            x1, y1, x2, y2 = box
            edge = min(x1 / w, y1 / h, 1 - x2 / w, 1 - y2 / h) < BORDER
            return {"file": fname, "kind": kind, "conf": round(float(c), 3),
                    "x1": round(x1), "y1": round(y1), "x2": round(x2), "y2": round(y2),
                    "eff_px": round(min(x2 - x1, y2 - y1) * k, 1), "border": int(edge)}
        errors += [row("FP", b, c) for b, c, t in zip(pb, pc, is_tp) if c >= conf and not t]
        errors += [row("FN", b, c) for b, c in zip(gt, gt_conf) if c < conf]

    _write(out / f"{name}_thresholds.csv", table)
    _write(out / f"{name}_errors.csv", errors, ["file", "kind", "conf", "x1", "y1", "x2", "y2", "eff_px", "border"])
    metrics = {"name": name, "images": len(images), "boxes": len(gc_all),
               "mAP50": round(float(r.box.map50), 3), "mAP50-95": round(float(r.box.map), 3),
               **at}
    _write(out / f"{name}_metrics.csv", [metrics])

    print(f"{name}: {len(images)} img, {len(gc_all)} вирв | mAP50 {metrics['mAP50']}  mAP50-95 {metrics['mAP50-95']}")
    print(f"{'conf':>5} {'P':>6} {'R':>6} {'F1':>6} {'TP':>5} {'FP':>5} {'FN':>5}")
    for row in table:
        mark = " <" if abs(row["conf"] - conf) < 1e-9 else ""
        print(f"{row['conf']:5.2f} {row['P']:6.3f} {row['R']:6.3f} {row['F1']:6.3f} "
              f"{row['TP']:5d} {row['FP']:5d} {row['FN']:5d}{mark}")


def _write(path: Path, rows: list[dict], fields: list[str] | None = None) -> None:
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fields or list(rows[0]))
        w.writeheader()
        w.writerows(rows)


if __name__ == "__main__":
    main()
