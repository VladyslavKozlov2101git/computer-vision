"""Створює короткий кліп із плиток для перевірки YOLO на відео.

Запуск з теки 05-yolo:
    python make_clip.py
"""
from __future__ import annotations

import argparse
from pathlib import Path

import cv2
import numpy as np


def make_clip(images: list[Path], out: Path, fps: int = 8, hold: float = 0.8, size: int = 512) -> None:
    frames: list[np.ndarray] = []
    n_frames = max(2, int(fps * hold))
    for path in images:
        img = cv2.imread(str(path))
        if img is None:
            continue
        img = cv2.resize(img, (size, size), interpolation=cv2.INTER_AREA)
        for t in np.linspace(0.0, 1.0, n_frames):
            scale = 1.0 + 0.08 * t  # легкий zoom-in
            m = cv2.getRotationMatrix2D((size / 2, size / 2), 0, scale)
            frames.append(cv2.warpAffine(img, m, (size, size)))
    if not frames:
        raise SystemExit("немає кадрів: перевірте data/images")
    out.parent.mkdir(parents=True, exist_ok=True)
    writer = cv2.VideoWriter(
        str(out), cv2.VideoWriter_fourcc(*"mp4v"), fps, (frames[0].shape[1], frames[0].shape[0])
    )
    for frame in frames:
        writer.write(frame)
    writer.release()
    print(f"{out}: {len(frames)} кадрів, {len(frames) / fps:.1f} с")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--images", type=Path, default=Path("data/images"))
    parser.add_argument("--out", type=Path, default=Path("data/clip.mp4"))
    parser.add_argument("--fps", type=int, default=8)
    args = parser.parse_args()
    images = sorted(args.images.glob("*.png")) + sorted(args.images.glob("*.jpg"))
    make_clip(images, args.out, fps=args.fps)


if __name__ == "__main__":
    main()
