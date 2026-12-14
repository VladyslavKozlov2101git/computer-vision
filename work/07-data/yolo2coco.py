"""YOLO -> COCO JSON для одного split + перевірка зворотною конвертацією.

YOLO: `class cx cy w h` у частках кадру. COCO: `[xmin, ymin, w, h]` у пікселях.
Розмір кадру береться з файлу, а не константою: у цьому датасеті є кадри
640×640, 4225×2509 і 5003×2509, і жорстко прописані 640 зсунули б рамки.

Приклад:
    python yolo2coco.py --root data/grouped --split valid
    python yolo2coco.py --root ../04-transfer/data/roboflow_raw --split test --out out/test_coco.json
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image

NAMES = ["Kupiansk_Craters"]


def yolo_to_coco(root: Path, split: str) -> dict:
    coco = {
        "images": [], "annotations": [],
        "categories": [{"id": i, "name": n} for i, n in enumerate(NAMES)],
    }
    for img_path in sorted((root / split / "images").iterdir()):
        with Image.open(img_path) as im:   # читає лише заголовок
            W, H = im.size
        image_id = len(coco["images"])
        coco["images"].append({"id": image_id, "file_name": img_path.name, "width": W, "height": H})
        label = root / split / "labels" / f"{img_path.stem}.txt"
        if not label.exists():
            continue
        for line in label.read_text().splitlines():
            if not line.strip():
                continue
            cls, cx, cy, w, h = map(float, line.split())
            coco["annotations"].append({
                "id": len(coco["annotations"]), "image_id": image_id, "category_id": int(cls),
                "bbox": [round((cx - w / 2) * W, 2), round((cy - h / 2) * H, 2),
                         round(w * W, 2), round(h * H, 2)],
                "area": round(w * W * h * H, 2), "iscrowd": 0,
            })
    return coco


def coco_to_yolo(coco: dict) -> dict[str, list[tuple[int, float, float, float, float]]]:
    """Назад у YOLO: {file_name: [(cls, cx, cy, w, h), ...]}."""
    images = {im["id"]: im for im in coco["images"]}
    out = {im["file_name"]: [] for im in coco["images"]}
    for a in coco["annotations"]:
        im = images[a["image_id"]]
        x, y, w, h = a["bbox"]
        W, H = im["width"], im["height"]
        out[im["file_name"]].append((a["category_id"], (x + w / 2) / W, (y + h / 2) / H, w / W, h / H))
    return out


def roundtrip_error(root: Path, split: str, coco: dict) -> float:
    """Максимальна розбіжність координат після YOLO -> COCO -> YOLO (у частках)."""
    worst = 0.0
    for name, boxes in coco_to_yolo(coco).items():
        label = root / split / "labels" / f"{Path(name).stem}.txt"
        orig = [tuple(map(float, l.split())) for l in label.read_text().splitlines() if l.strip()] \
            if label.exists() else []
        assert len(orig) == len(boxes), f"{name}: {len(orig)} != {len(boxes)} рамок"
        for a, b in zip(orig, boxes):
            assert int(a[0]) == b[0], f"{name}: клас змінився"
            worst = max(worst, *(abs(u - v) for u, v in zip(a[1:], b[1:])))
    return worst


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", type=Path, default=Path("data/grouped"))
    ap.add_argument("--split", default="valid")
    ap.add_argument("--out", type=Path)
    args = ap.parse_args()
    out = args.out or Path("out") / f"{args.split}_coco.json"

    coco = yolo_to_coco(args.root, args.split)
    err = roundtrip_error(args.root, args.split, coco)
    # bbox округлено до 0.01 px; на кадрі ≥ 100 px це < 1e-4 частки
    assert err < 1e-4, f"round-trip розбіжність {err:.2e}"

    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(coco, ensure_ascii=False), encoding="utf-8")
    print(f"{out}: {len(coco['images'])} зображень, {len(coco['annotations'])} рамок, "
          f"round-trip ≤ {err:.1e}")


if __name__ == "__main__":
    main()
