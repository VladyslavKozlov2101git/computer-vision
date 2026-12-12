"""Конвертує YOLO-експорт Roboflow у класифікаційні плитки для заняття 04.

Приклад (режим сітки, за замовчуванням):
    python import_roboflow.py --src "C:/Users/vladi/Downloads/Kupiansk_Craters 2.v16i.yolov11.zip"

Що робить:
1. Читає `train/`, `valid/`, `test/` з YOLO-експорту (zip або розпакована тека).
2. Нарізає кожне зображення сіткою 256×256 із перекриттям 50%.
3. Тайл -> crater, якщо в ньому є центр bbox або >=50% площі bbox; інакше background.
4. Зберігає split Roboflow без перемішування: train / valid / test.
5. Пише `manifest.csv` із походженням кожного тайла.

Режим `--mode center` (старий) вирізає патч навколо кожного bbox — вирва
завжди в центрі. Для навчання на повних тайлах краще `tile` (default).

Результат: data/tiles_real/{train,valid,test}/{crater,background}/*.jpg
Плитки 256×256, JPEG q=92. Дані gitignore-яться.
"""
from __future__ import annotations

import argparse
import csv
import random
import shutil
import zipfile
from pathlib import Path

import cv2
import numpy as np

SPLITS = ("train", "valid", "test")
PATCH = 256


def ensure_source(src: Path, work: Path) -> Path:
    """Повертає теку з train/valid/test, розпаковуючи zip за потреби."""
    if src.is_dir():
        return src
    if src.suffix.lower() != ".zip":
        raise SystemExit(f"Очікую теку або .zip, отримав: {src}")
    dst = work / "data" / "roboflow_raw"
    marker = dst / "train" / "images"
    if marker.exists():
        print(f"використовую вже розпаковане: {dst}")
        return dst
    print(f"розпаковую {src.name} -> {dst}")
    dst.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(src) as zf:
        zf.extractall(dst)
    return dst


def read_boxes(label_path: Path) -> list[tuple[int, float, float, float, float]]:
    """YOLO: class x_center y_center width height, усі координати 0..1."""
    boxes = []
    if not label_path.exists():
        return boxes
    for line in label_path.read_text(encoding="utf-8").splitlines():
        parts = line.split()
        if len(parts) < 5:
            continue
        cls = int(float(parts[0]))
        x, y, w, h = map(float, parts[1:5])
        boxes.append((cls, x, y, w, h))
    return boxes


def crop_patch(img: np.ndarray, cx: float, cy: float, size: int) -> np.ndarray:
    """Вирізає квадрат size×size навколо (cx, cy), не виходячи за межі зображення."""
    h, w = img.shape[:2]
    size = min(size, w, h)
    if w >= size and h >= size:
        x0 = int(round(cx - size / 2))
        y0 = int(round(cy - size / 2))
        x0 = min(max(0, x0), w - size)
        y0 = min(max(0, y0), h - size)
        return img[y0 : y0 + size, x0 : x0 + size]

    half = size // 2
    x0, y0 = int(round(cx - half)), int(round(cy - half))
    pad_l, pad_t = max(0, -x0), max(0, -y0)
    pad_r, pad_b = max(0, x0 + size - w), max(0, y0 + size - h)
    img = cv2.copyMakeBorder(img, pad_t, pad_b, pad_l, pad_r, cv2.BORDER_REFLECT_101)
    patch = img[y0 + pad_t : y0 + pad_t + size, x0 + pad_l : x0 + pad_l + size]
    if patch.shape[0] != size or patch.shape[1] != size:
        patch = cv2.resize(patch, (size, size), interpolation=cv2.INTER_AREA)
    return patch


def resize_patch(patch: np.ndarray, size: int = PATCH) -> np.ndarray:
    return cv2.resize(patch, (size, size), interpolation=cv2.INTER_AREA)


def adaptive_size(box_w: float, box_h: float) -> int:
    """Розмір вікна під масштаб вирви: у 3.5 раза більше за max сторону, 96..384 px."""
    return int(np.clip(round(3.5 * max(box_w, box_h)), 96, 384))


def box_rects(boxes, w: int, h: int):
    rects = []
    for cls, x, y, bw, bh in boxes:
        if cls != 0:
            continue
        rects.append(
            (
                (x - bw / 2) * w,
                (y - bh / 2) * h,
                (x + bw / 2) * w,
                (y + bh / 2) * h,
                bw * w,
                bh * h,
            )
        )
    return rects


def sample_positive(rects, w, h, rng, used, max_per_image, jitter):
    picks = []
    order = list(rects)
    rng.shuffle(order)
    for x0, y0, x1, y1, bw, bh in order:
        if len(picks) >= max_per_image:
            break
        cx = (x0 + x1) / 2 + rng.uniform(-jitter, jitter) * PATCH
        cy = (y0 + y1) / 2 + rng.uniform(-jitter, jitter) * PATCH
        if any((cx - px) ** 2 + (cy - py) ** 2 < (0.6 * PATCH) ** 2 for px, py in used):
            continue
        used.append((cx, cy))
        picks.append((cx, cy, adaptive_size(bw, bh)))
    return picks


def sample_negative(rects, w, h, rng, size, attempts=40):
    for _ in range(attempts):
        cx = rng.uniform(0, w)
        cy = rng.uniform(0, h)
        x0, y0 = cx - size / 2, cy - size / 2
        x1, y1 = cx + size / 2, cy + size / 2
        ok = True
        for bx0, by0, bx1, by1, _bw, _bh in rects:
            ix = max(0.0, min(x1, bx1) - max(x0, bx0))
            iy = max(0.0, min(y1, by1) - max(y0, by0))
            if ix * iy > 0.02 * size * size:
                ok = False
                break
        if ok:
            return cx, cy
    return None


def axis_origins(length: int, tile: int, stride: int) -> list[int]:
    """Початкові координати сітки по одній осі, з останнім тайлом біля краю."""
    if length <= tile:
        return [0]
    out = list(range(0, length - tile + 1, stride))
    if out[-1] != length - tile:
        out.append(length - tile)
    return out


def tile_is_positive(rects, x0: int, y0: int, size: int) -> bool:
    """Тайл позитивний, якщо містить центр bbox або >=50% площі bbox."""
    for bx0, by0, bx1, by1, bw, bh in rects:
        cx, cy = (bx0 + bx1) / 2, (by0 + by1) / 2
        if x0 <= cx < x0 + size and y0 <= cy < y0 + size:
            return True
        ix = max(0.0, min(x0 + size, bx1) - max(x0, bx0))
        iy = max(0.0, min(y0 + size, by1) - max(y0, by0))
        if bw * bh > 0 and (ix * iy) / (bw * bh) >= 0.5:
            return True
    return False


def pick_tiles(tiles, n, size, rng, min_dist=0.6):
    """Випадкові тайли з мінімальною відстанню між центрами (щоб не дублювати сусідні)."""
    rng.shuffle(tiles)
    picked = []
    min_d2 = (min_dist * size) ** 2
    for x0, y0 in tiles:
        cx, cy = x0 + size / 2, y0 + size / 2
        if any((cx - p[0]) ** 2 + (cy - p[1]) ** 2 < min_d2 for p in picked):
            continue
        picked.append((cx, cy, x0, y0))
        if len(picked) >= n:
            break
    return picked


def save_tile(
    img: np.ndarray,
    x0: int,
    y0: int,
    size: int,
    out_dir: Path,
    name: str,
    source: str,
    split: str,
    cls: str,
    rows: list[dict],
) -> None:
    patch = img[y0 : y0 + size, x0 : x0 + size]
    patch = resize_patch(patch)
    cv2.imwrite(str(out_dir / name), patch, [cv2.IMWRITE_JPEG_QUALITY, 92])
    rows.append(
        {
            "split": split,
            "class": cls,
            "file": name,
            "source": source,
            "box_w": "",
            "box_h": "",
            "crop_px": size,
            "cx": round(x0 + size / 2, 1),
            "cy": round(y0 + size / 2, 1),
        }
    )


def process_tile_split(
    src: Path,
    dst: Path,
    split: str,
    cap_pos: int,
    cap_neg: int,
    max_pos_per_image: int,
    max_neg_per_image: int,
    tile: int,
    overlap: float,
    seed: int,
    rows: list[dict],
) -> tuple[int, int]:
    rng = random.Random(seed)
    img_dir = src / split / "images"
    lbl_dir = src / split / "labels"
    images = sorted(p for p in img_dir.glob("*") if p.suffix.lower() in {".jpg", ".jpeg", ".png", ".tif", ".tiff"})
    rng.shuffle(images)

    out_pos = dst / split / "crater"
    out_neg = dst / split / "background"
    out_pos.mkdir(parents=True, exist_ok=True)
    out_neg.mkdir(parents=True, exist_ok=True)

    stride = max(1, int(round(tile * (1 - overlap))))
    pos_n = neg_n = 0

    for img_path in images:
        if pos_n >= cap_pos and neg_n >= cap_neg:
            break
        img = cv2.imread(str(img_path))
        if img is None:
            continue
        h, w = img.shape[:2]
        if min(h, w) < 96:
            continue  # крихітні прев'ю: апскейл дає штучні патерни
        boxes = read_boxes(lbl_dir / (img_path.stem + ".txt"))
        rects = box_rects(boxes, w, h)

        size = min(tile, w, h)
        xs = axis_origins(w, size, stride if size == tile else size)
        ys = axis_origins(h, size, stride if size == tile else size)

        positive, negative = [], []
        for y0 in ys:
            for x0 in xs:
                (positive if tile_is_positive(rects, x0, y0, size) else negative).append((x0, y0))

        if pos_n < cap_pos and positive:
            for cx, cy, x0, y0 in pick_tiles(positive, max_pos_per_image, size, rng):
                name = f"crater_{split}_{pos_n:04d}.jpg"
                save_tile(img, x0, y0, size, out_pos, name, img_path.name, split, "crater", rows)
                pos_n += 1
                if pos_n >= cap_pos:
                    break

        if neg_n < cap_neg and negative:
            for cx, cy, x0, y0 in pick_tiles(negative, max_neg_per_image, size, rng):
                name = f"background_{split}_{neg_n:04d}.jpg"
                save_tile(img, x0, y0, size, out_neg, name, img_path.name, split, "background", rows)
                neg_n += 1
                if neg_n >= cap_neg:
                    break

        if (pos_n + neg_n) % 200 == 0 and (pos_n + neg_n):
            print(f"  {split}: {pos_n} crater / {neg_n} background")

    print(f"{split}: {pos_n} crater / {neg_n} background -> {dst / split}")
    return pos_n, neg_n


def process_center_split(
    src: Path,
    dst: Path,
    split: str,
    cap_pos: int,
    cap_neg: int,
    max_pos_per_image: int,
    max_neg_per_image: int,
    jitter: float,
    seed: int,
    rows: list[dict],
) -> tuple[int, int]:
    rng = random.Random(seed)
    img_dir = src / split / "images"
    lbl_dir = src / split / "labels"
    images = sorted(p for p in img_dir.glob("*") if p.suffix.lower() in {".jpg", ".jpeg", ".png", ".tif", ".tiff"})
    rng.shuffle(images)

    out_pos = dst / split / "crater"
    out_neg = dst / split / "background"
    out_pos.mkdir(parents=True, exist_ok=True)
    out_neg.mkdir(parents=True, exist_ok=True)

    pos_n = neg_n = 0
    for img_path in images:
        if pos_n >= cap_pos and neg_n >= cap_neg:
            break
        img = cv2.imread(str(img_path))
        if img is None:
            continue
        h, w = img.shape[:2]
        if min(h, w) < 96:
            continue
        boxes = read_boxes(lbl_dir / (img_path.stem + ".txt"))
        rects = box_rects(boxes, w, h)

        if pos_n < cap_pos and rects:
            used: list[tuple[float, float]] = []
            for cx, cy, size in sample_positive(rects, w, h, rng, used, max_pos_per_image, jitter):
                patch = crop_patch(img, cx, cy, size)
                patch = resize_patch(patch)
                name = f"crater_{split}_{pos_n:04d}.jpg"
                cv2.imwrite(str(out_pos / name), patch, [cv2.IMWRITE_JPEG_QUALITY, 92])
                rows.append(
                    {
                        "split": split,
                        "class": "crater",
                        "file": name,
                        "source": img_path.name,
                        "box_w": round(size / 3.5, 1),
                        "box_h": round(size / 3.5, 1),
                        "crop_px": size,
                        "cx": round(cx, 1),
                        "cy": round(cy, 1),
                    }
                )
                pos_n += 1
                if pos_n >= cap_pos:
                    break

        if neg_n < cap_neg and rects:
            for _ in range(max_neg_per_image):
                if neg_n >= cap_neg:
                    break
                size = int(rng.choice([adaptive_size(r[4], r[5]) for r in rects]))
                center = sample_negative(rects, w, h, rng, size)
                if center is None:
                    continue
                patch = crop_patch(img, center[0], center[1], size)
                patch = resize_patch(patch)
                name = f"background_{split}_{neg_n:04d}.jpg"
                cv2.imwrite(str(out_neg / name), patch, [cv2.IMWRITE_JPEG_QUALITY, 92])
                rows.append(
                    {
                        "split": split,
                        "class": "background",
                        "file": name,
                        "source": img_path.name,
                        "box_w": "",
                        "box_h": "",
                        "crop_px": size,
                        "cx": round(center[0], 1),
                        "cy": round(center[1], 1),
                    }
                )
                neg_n += 1

        if (pos_n + neg_n) % 200 == 0 and (pos_n + neg_n):
            print(f"  {split}: {pos_n} crater / {neg_n} background")

    print(f"{split}: {pos_n} crater / {neg_n} background -> {dst / split}")
    return pos_n, neg_n


def balance_split(dst: Path, split: str, seed: int) -> None:
    """Вирівнює класи в межах split, видаляючи надлишок із більшого класу."""
    pos = sorted((dst / split / "crater").glob("*.jpg"))
    neg = sorted((dst / split / "background").glob("*.jpg"))
    if not pos or not neg or len(pos) == len(neg):
        return
    rng = random.Random(seed)
    larger_dir = pos if len(pos) > len(neg) else neg
    n_remove = abs(len(pos) - len(neg))
    for path in rng.sample(larger_dir, n_remove):
        path.unlink()
    print(
        f"balance {split}: -{n_remove} {larger_dir[0].parent.name}, "
        f"тепер {min(len(pos), len(neg))}/{min(len(pos), len(neg))}"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--src", required=True, type=Path, help="zip або тека YOLO-експорту Roboflow")
    parser.add_argument("--out", type=Path, default=Path("data/tiles_real"))
    parser.add_argument("--mode", choices=("tile", "center"), default="tile")
    parser.add_argument("--tile", type=int, default=256, help="сторона тайла для mode=tile")
    parser.add_argument("--overlap", type=float, default=0.5, help="перекриття сітки, 0..0.9")
    parser.add_argument("--train-per-class", type=int, default=800)
    parser.add_argument("--valid-per-class", type=int, default=200)
    parser.add_argument("--test-per-class", type=int, default=250)
    parser.add_argument("--max-pos-per-image", type=int, default=4)
    parser.add_argument("--max-neg-per-image", type=int, default=4)
    parser.add_argument("--jitter", type=float, default=0.12, help="тільки для mode=center")
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--clean", action="store_true", help="видалити старий data/tiles_real")
    args = parser.parse_args()

    work = Path(__file__).resolve().parent
    src = ensure_source(args.src.expanduser().resolve(), work)
    if args.clean and args.out.exists():
        shutil.rmtree(args.out)

    caps = {
        "train": args.train_per_class,
        "valid": args.valid_per_class,
        "test": args.test_per_class,
    }

    rows: list[dict] = []
    for i, split in enumerate(SPLITS):
        if not (src / split / "images").exists():
            print(f"пропускаю {split}: немає теки images")
            continue
        if args.mode == "tile":
            process_tile_split(
                src,
                args.out,
                split,
                caps[split],
                caps[split],
                args.max_pos_per_image,
                args.max_neg_per_image,
                args.tile,
                args.overlap,
                args.seed + i,
                rows,
            )
        else:
            process_center_split(
                src,
                args.out,
                split,
                caps[split],
                caps[split],
                args.max_pos_per_image,
                args.max_neg_per_image,
                args.jitter,
                args.seed + i,
                rows,
            )
        balance_split(args.out, split, args.seed + i)

    rows = [r for r in rows if (args.out / r["split"] / r["class"] / r["file"]).exists()]
    manifest = args.out / "manifest.csv"
    with open(manifest, "w", newline="", encoding="utf-8") as f:
        wr = csv.DictWriter(
            f,
            fieldnames=["split", "class", "file", "source", "box_w", "box_h", "crop_px", "cx", "cy"],
        )
        wr.writeheader()
        wr.writerows(rows)
    print(f"\nГотово ({args.mode}): {len(rows)} плиток, manifest -> {manifest}")


if __name__ == "__main__":
    main()
