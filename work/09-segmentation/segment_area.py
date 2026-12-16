"""Площі й обсяг: рамка × 0,51 vs маска (YOLO → SAM / YOLO26-seg).

Бере реальні плитки вирв (за замовчуванням серія `tiles_yes`, 640×640, GSD
0.17 м/пкс), знаходить вирви донавченим детектором із заняття 08, будує маску
кожною рамкою як prompt для SAM (або бере маски з fine-tuned YOLO26-seg) і
порівнює площу:
    bbox-формула:  bbox_area × 0.51²
    маска:         mask.sum()
Різниця масштабується на GSD² для м². Обсяг порівнюється як індекс
V ∝ A^1.5 (конус із тією самою формою, глибина ∝ діаметру), а не як
абсолютні м³ дисертації.

Приклади:
    python segment_area.py --series tiles_yes --limit 15
    python segment_area.py --backend yolo-seg --seg-weights runs/craters-seg/weights/best.pt
"""
from __future__ import annotations

import argparse
import csv
from pathlib import Path

import cv2
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from ultralytics import SAM, YOLO

HERE = Path(__file__).resolve().parent
L07 = HERE.parent / "07-data"
MANIFEST = L07 / "out" / "manifest_split.csv"
GROUPED = L07 / "data" / "grouped"
DETECTOR = HERE.parent / "08-finetune" / "runs" / "grouped_C_s0" / "weights" / "best.pt"
K_BBOX = 0.51
BINS = [0.0, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1.001]


def write_csv(path: Path, rows: list[dict], fields: list[str] | None = None) -> None:
    if not rows:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fields or list(rows[0]))
        w.writeheader()
        w.writerows(rows)


def dataset_paths() -> dict[str, tuple[Path, str]]:
    """basename -> (шлях у grouped, split)."""
    out: dict[str, tuple[Path, str]] = {}
    for split, folder in (("train", "train"), ("valid", "valid"), ("test", "test")):
        d = GROUPED / folder / "images"
        if d.is_dir():
            for p in d.iterdir():
                if p.is_file():
                    out[p.name] = (p, split)
    return out


def select_images(manifest: Path, paths: dict[str, tuple[Path, str]], series: str,
                  split: str | None, limit: int) -> list[dict]:
    rows = list(csv.DictReader(manifest.open(encoding="utf-8")))
    chosen = []
    for r in rows:
        if r["series"] != series:
            continue
        if split and r["split"] != split:
            continue
        if r["file"] not in paths:
            continue
        path, sp = paths[r["file"]]
        chosen.append({"file": r["file"], "path": path, "split": sp,
                       "series": r["series"], "n_gt": int(r["n_boxes"])})
    chosen.sort(key=lambda r: (-r["n_gt"], r["file"]))
    return chosen[:limit] if limit > 0 else chosen


def volume_index_ratio(mask_areas: np.ndarray, formula_areas: np.ndarray) -> float:
    """Відношення сумарного V∝A^1.5: маска / bbox-формула."""
    return float(np.sum(mask_areas ** 1.5) / (np.sum(formula_areas ** 1.5) + 1e-9))


def overlay_masks(img: np.ndarray, boxes: np.ndarray, masks: np.ndarray, colors: list[tuple]) -> np.ndarray:
    """Напівпрозорі маски + контури + рамки на BGR-кадрі."""
    out = img.copy()
    for i, (box, mask) in enumerate(zip(boxes, masks)):
        color = colors[i % len(colors)]  # RGB
        m = mask.astype(bool)
        if not m.any():
            continue
        out[m] = (0.45 * out[m] + 0.55 * np.array(color[::-1])).astype(np.uint8)
        cnts, _ = cv2.findContours(m.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        cv2.drawContours(out, cnts, -1, color[::-1], 1)
        x1, y1, x2, y2 = (int(round(v)) for v in box)
        cv2.rectangle(out, (x1, y1), (x2, y2), (0, 255, 255), 1)
    return out


def resolve_masks(res, h: int, w: int) -> np.ndarray:
    """Маски результату SAM/YOLO-seg → bool (N, h, w)."""
    if res.masks is None or res.masks.data is None:
        return np.zeros((0, h, w), bool)
    m = res.masks.data.cpu().numpy()
    if m.shape[1:] != (h, w):
        m = np.stack([cv2.resize(x.astype(np.uint8), (w, h), interpolation=cv2.INTER_NEAREST).astype(bool)
                      for x in m])
    return m.astype(bool)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--weights", type=Path, default=DETECTOR, help="детектор рамок (заняття 08)")
    ap.add_argument("--backend", choices=("sam", "yolo-seg"), default="sam")
    ap.add_argument("--sam-weights", default="mobile_sam.pt")
    ap.add_argument("--seg-weights", type=Path, help="fine-tuned YOLO-seg ваги для --backend yolo-seg")
    ap.add_argument("--series", default="tiles_yes")
    ap.add_argument("--split", default=None, help="train/valid/test; порожньо — усі")
    ap.add_argument("--limit", type=int, default=15)
    ap.add_argument("--conf", type=float, default=0.25)
    ap.add_argument("--imgsz", type=int, default=640)
    ap.add_argument("--gsd", type=float, default=0.17, help="м/піксель для tiles 2026")
    ap.add_argument("--device", default="0")
    ap.add_argument("--vis", type=int, default=4)
    ap.add_argument("--out", type=Path, default=HERE / "out")
    args = ap.parse_args()

    if not args.weights.exists():
        raise SystemExit(f"немає детектора: {args.weights} — спершу заняття 08")
    paths = dataset_paths()
    images = select_images(MANIFEST, paths, args.series, args.split, args.limit)
    if not images:
        raise SystemExit(f"немає зображень series={args.series}")

    detector = YOLO(str(args.weights))
    if args.backend == "sam":
        sam = SAM(args.sam_weights)
        seg = None
    else:
        if not args.seg_weights or not args.seg_weights.exists():
            raise SystemExit("--backend yolo-seg потребує --seg-weights з fine-tuned масками")
        seg = YOLO(str(args.seg_weights))
        sam = None

    out = args.out
    masks_dir = out / "masks"
    masks_dir.mkdir(parents=True, exist_ok=True)
    objects: list[dict] = []
    by_image: list[dict] = []
    vis_items: list[tuple[np.ndarray, str, int]] = []
    mask_arrays: dict[str, np.ndarray] = {}

    for idx, item in enumerate(images, 1):
        img_path = item["path"]
        img = cv2.imread(str(img_path))
        if img is None:
            continue
        h, w = img.shape[:2]
        if args.backend == "sam":
            res = detector.predict(str(img_path), conf=args.conf, imgsz=args.imgsz,
                                   device=args.device, verbose=False)[0]
            boxes = res.boxes.xyxy.cpu().numpy() if res.boxes is not None else np.zeros((0, 4))
            scores = res.boxes.conf.cpu().numpy() if res.boxes is not None else np.zeros((0,))
            if len(boxes) == 0:
                by_image.append({"file": item["file"], "objects": 0, "bbox_formula_px": 0,
                                 "mask_px": 0, "ratio_mask_to_formula": 0, "mask_m2": 0,
                                 "formula_m2": 0})
                continue
            sres = sam(str(img_path), bboxes=boxes.tolist(), device=args.device, verbose=False)[0]
            masks = resolve_masks(sres, h, w)
            if len(masks) != len(boxes):
                # SAM може повернути інший порядок/кількість: зіставляємо за IoU з prompt-рамками
                keep_boxes, keep_masks, keep_scores = [], [], []
                for m, b, c in zip(masks, boxes[:len(masks)], scores[:len(masks)]):
                    ys, xs = np.where(m)
                    if len(xs) == 0:
                        continue
                    keep_boxes.append(b)
                    keep_masks.append(m)
                    keep_scores.append(c)
                boxes, masks, scores = np.array(keep_boxes), np.array(keep_masks), np.array(keep_scores)
        else:
            res = seg.predict(str(img_path), conf=args.conf, imgsz=args.imgsz,
                              device=args.device, verbose=False)[0]
            boxes = res.boxes.xyxy.cpu().numpy() if res.boxes is not None else np.zeros((0, 4))
            scores = res.boxes.conf.cpu().numpy() if res.boxes is not None else np.zeros((0,))
            masks = resolve_masks(res, h, w)
            if len(masks) == 0:
                by_image.append({"file": item["file"], "objects": 0, "bbox_formula_px": 0,
                                 "mask_px": 0, "ratio_mask_to_formula": 0, "mask_m2": 0,
                                 "formula_m2": 0})
                continue

        mask_arrays[f"tile_{idx:02d}"] = masks
        img_rows = []
        for j, (box, mask, score) in enumerate(zip(boxes, masks, scores), 1):
            x1, y1, x2, y2 = (float(v) for v in box)
            bbox_px = max(0.0, x2 - x1) * max(0.0, y2 - y1)
            formula_px = bbox_px * K_BBOX ** 2
            mask_px = int(mask.sum())
            row = {
                "tile": f"tile_{idx:02d}", "file": item["file"], "series": item["series"],
                "split": item["split"], "obj": j, "score": round(float(score), 3),
                "x1": round(x1, 1), "y1": round(y1, 1), "x2": round(x2, 1), "y2": round(y2, 1),
                "bbox_px": round(bbox_px, 1), "formula_px": round(formula_px, 1),
                "mask_px": mask_px,
                "ratio_mask_to_bbox": round(mask_px / (bbox_px + 1e-9), 4),
                "ratio_mask_to_formula": round(mask_px / (formula_px + 1e-9), 4),
                "formula_m2": round(formula_px * args.gsd ** 2, 3),
                "mask_m2": round(mask_px * args.gsd ** 2, 3),
            }
            objects.append(row)
            img_rows.append(row)

        formula_sum = sum(r["formula_px"] for r in img_rows)
        mask_sum = sum(r["mask_px"] for r in img_rows)
        by_image.append({
            "file": item["file"], "objects": len(img_rows),
            "bbox_formula_px": round(formula_sum, 1), "mask_px": int(mask_sum),
            "ratio_mask_to_formula": round(mask_sum / (formula_sum + 1e-9), 4),
            "formula_m2": round(formula_sum * args.gsd ** 2, 2),
            "mask_m2": round(mask_sum * args.gsd ** 2, 2),
        })
        if len(vis_items) < args.vis and len(masks):
            ov = overlay_masks(img, boxes, masks, [(255, 80, 80), (80, 220, 120), (80, 140, 255), (255, 190, 60)])
            vis_items.append((ov, f"tile_{idx:02d} · {len(masks)} масок", len(masks)))
        print(f"[{idx}/{len(images)}] {Path(item['file']).name[:38]}: {len(masks)} об'єктів")

    if not objects:
        raise SystemExit("жодної маски — перевірте модель/поріг")

    write_csv(out / "area_objects.csv", objects)
    write_csv(out / "area_by_image.csv", by_image)
    formula = np.array([r["formula_px"] for r in objects], float)
    mask_a = np.array([r["mask_px"] for r in objects], float)
    bbox_a = np.array([r["bbox_px"] for r in objects], float)
    summary = [{
        "images": len([b for b in by_image if b["objects"] > 0]),
        "objects": len(objects),
        "series": args.series,
        "backend": args.backend,
        "gsd_m_per_px": args.gsd,
        "bbox_formula_px": round(float(formula.sum()), 1),
        "mask_px": int(mask_a.sum()),
        "mask_to_formula_area": round(float(mask_a.sum() / formula.sum()), 4),
        "mask_to_bbox_area": round(float(mask_a.sum() / bbox_a.sum()), 4),
        "median_per_object_mask_to_formula": round(float(np.median(mask_a / formula)), 4),
        "p10_per_object_mask_to_formula": round(float(np.percentile(mask_a / formula, 10)), 4),
        "p90_per_object_mask_to_formula": round(float(np.percentile(mask_a / formula, 90)), 4),
        "formula_m2": round(float(formula.sum() * args.gsd ** 2), 2),
        "mask_m2": round(float(mask_a.sum() * args.gsd ** 2), 2),
        "volume_index_ratio": round(volume_index_ratio(mask_a, formula), 4),
        "gt_objects": int(sum(i["n_gt"] for i in images)),
    }]
    write_csv(out / "area_summary.csv", summary)

    # гістограма відношення площа маски / bbox-формула
    ratios = mask_a / formula
    fig, ax = plt.subplots(figsize=(7, 4))
    ax.hist(np.clip(ratios, 0, 3), bins=30, color="#4c9be8", edgecolor="white")
    ax.axvline(1.0, color="#d64545", ls="--", lw=1.5, label="bbox × 0,51² = маска")
    ax.axvline(float(np.median(ratios)), color="#222", ls="-", lw=1.2, label=f"медіана {np.median(ratios):.2f}")
    ax.set_xlabel("площа маски / (площа bbox × 0,51²)")
    ax.set_ylabel("вирв")
    ax.set_title(f"{args.series}: маска vs bbox-формула ({len(objects)} вирв)")
    ax.legend()
    ax.grid(alpha=.25)
    plt.tight_layout()
    plt.savefig(out / "02_area_ratio.png", dpi=120)
    plt.close(fig)

    if vis_items:
        fig, axes = plt.subplots(1, len(vis_items), figsize=(4.2 * len(vis_items), 4.4))
        for ax, (ov, title, _) in zip(np.atleast_1d(axes), vis_items):
            ax.imshow(cv2.cvtColor(ov, cv2.COLOR_BGR2RGB))
            ax.set_title(title, fontsize=10)
            ax.axis("off")
        fig.suptitle("YOLO → SAM: маска (колір) у рамці детектора (жовта)", fontsize=11)
        plt.tight_layout()
        plt.savefig(out / "03_masks_overlay.png", dpi=120)
        plt.close(fig)

    for name, arr in mask_arrays.items():
        np.savez_compressed(masks_dir / f"{name}.npz", masks=arr)

    s = summary[0]
    print(f"\n{s['objects']} вирв на {s['images']} плитках | маска / bbox×0.51² = "
          f"{s['mask_to_formula_area']:.3f} (медіана {s['median_per_object_mask_to_formula']:.3f}, "
          f"p10–p90 {s['p10_per_object_mask_to_formula']:.2f}–{s['p90_per_object_mask_to_formula']:.2f})")
    print(f"площа: bbox-формула {s['formula_m2']:.1f} м² vs маска {s['mask_m2']:.1f} м² | "
          f"V∝A^1.5: {s['volume_index_ratio']:.3f} | ваги/маски в {out}")


if __name__ == "__main__":
    main()
