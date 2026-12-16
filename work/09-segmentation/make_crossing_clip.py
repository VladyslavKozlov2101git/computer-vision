"""Синтетичний кліп для line crossing: справжня плитка вирв їде знизу вгору.

Усі вирви на плитці рухаються в одному напрямку (вгору) і мають перетнути
горизонтальну лінію y = H/2 рівно один раз. Це дає контрольоване відео для
перевірки ByteTrack / BoT-SORT і лічильника перетинів.

Приклад:
    python make_crossing_clip.py
    python make_crossing_clip.py --file craters-YES_...jpg --step 8
"""
from __future__ import annotations

import argparse
import csv
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
MANIFEST = HERE.parent / "07-data" / "out" / "manifest_split.csv"
GROUPED = HERE.parent / "07-data" / "data" / "grouped"


def find_image(name: str) -> Path:
    for folder in ("train", "valid", "test"):
        p = GROUPED / folder / "images" / name
        if p.exists():
            return p
    raise FileNotFoundError(name)


def pick_tile(series: str = "tiles_yes") -> str:
    rows = [r for r in csv.DictReader(MANIFEST.open(encoding="utf-8")) if r["series"] == series]
    if not rows:
        raise SystemExit(f"немає рядків series={series} в {MANIFEST}")
    rows.sort(key=lambda r: (-int(r["n_boxes"]), r["file"]))
    return rows[0]["file"]


def make_clip(tile_path: Path, out: Path, step: int = 8, fps: int = 8) -> tuple[int, int, int, int]:
    tile = cv2.imread(str(tile_path))
    if tile is None:
        raise SystemExit(f"не читається {tile_path}")
    h, w = tile.shape[:2]
    frames = []
    # плитка спускається з-під нижнього краю, проходить кадр і виходить зверху
    for y_top in range(h, -h - 1, -step):
        canvas = np.full((h, w, 3), 38, dtype=np.uint8)
        y0, y1 = max(0, y_top), min(h, y_top + h)
        if y1 > y0:
            canvas[y0:y1] = tile[y0 - y_top:y1 - y_top]
        frames.append(canvas)
    out.parent.mkdir(parents=True, exist_ok=True)
    writer = cv2.VideoWriter(str(out), cv2.VideoWriter_fourcc(*"mp4v"), fps, (w, h))
    for f in frames:
        writer.write(f)
    writer.release()
    line_y = h // 2
    print(f"{out}: {len(frames)} кадрів, {len(frames) / fps:.1f} с, {w}×{h}, лінія y={line_y}, "
          f"плитка {tile_path.name[:44]}")
    return w, h, line_y, len(frames)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--file", default=None, help="ім'я файлу плитки; без нього — найгустіша tiles_yes")
    ap.add_argument("--series", default="tiles_yes")
    ap.add_argument("--out", type=Path, default=HERE / "data" / "panning_tile.mp4")
    ap.add_argument("--step", type=int, default=8, help="зсув плитки за кадр, px")
    ap.add_argument("--fps", type=int, default=8)
    args = ap.parse_args()
    name = args.file or pick_tile(args.series)
    make_clip(find_image(name), args.out, args.step, args.fps)


if __name__ == "__main__":
    main()
