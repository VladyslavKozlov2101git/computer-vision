"""Генерує синтетичні плитки 256x256 у data/tiles/{crater,background}.

Запуск з теки 04-transfer:
    python make_tiles.py              # 150 + 150 плиток
    python make_tiles.py --n 200      # 200 + 200
    python make_tiles.py --force      # перезаписати наявні

Це навчальний датасет-замінник. Коли матимете 200–300 власних розмічених
плиток, покладіть їх у data/tiles/{crater,background} (та сама структура)
і не запускайте генератор. Справжні 10 плиток із занять 01–02 ноутбук бере
окремо — для перевірки domain gap.
"""
from __future__ import annotations

import argparse
from pathlib import Path

import cv2
import numpy as np

TINT = np.array([0.85, 1.0, 0.9], np.float32)  # зеленкуватий відтінок (BGR)


def terrain(rng: np.random.Generator, size: int) -> np.ndarray:
    """Згладжений шум у вузькому діапазоні яскравості + дрібне зерно."""
    base = cv2.GaussianBlur(
        rng.normal(0, 1, (size, size)).astype(np.float32), (0, 0), size / 5.5
    )
    base = (base - base.min()) / (np.ptp(base) + 1e-9)
    lo, hi = (65, 155)
    g = lo + base * (hi - lo) + rng.normal(0, 4, (size, size))
    return np.clip(g[..., None] * TINT, 0, 255).astype(np.float32)


def blob(img: np.ndarray, cx: float, cy: float, r: float, dv: float, soft: float = 0.35) -> None:
    """М'яка пляма: dv > 0 світліша, dv < 0 темніша."""
    yy, xx = np.ogrid[: img.shape[0], : img.shape[1]]
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / r
    img += (dv * np.exp(-(d**2) / (2 * soft**2)))[..., None]


def draw_crater(img: np.ndarray, rng: np.random.Generator) -> None:
    """Темна чаша + світле кільце вала — сигнатура класу «вирва»."""
    size = img.shape[0]
    margin = int(size * 0.22)
    cx, cy = rng.integers(margin, size - margin, 2)
    r = rng.integers(int(size * 0.06), int(size * 0.16))
    yy, xx = np.ogrid[:size, :size]
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / r
    img += (-55 * np.exp(-(d**2) / (2 * 0.55**2)))[..., None]
    img += (55 * np.exp(-((d - 1.2) ** 2) / (2 * 0.3**2)))[..., None]
    blob(img, cx - r * 0.35, cy - r * 0.35, r * 0.6, -12)  # легка асиметрія світла


def draw_background(img: np.ndarray, rng: np.random.Generator) -> None:
    """Пастки для порогів: тінь або світлий «дах»."""
    size = img.shape[0]
    if rng.random() < 0.5:
        blob(
            img,
            rng.integers(int(size * 0.1), int(size * 0.9)),
            rng.integers(int(size * 0.1), int(size * 0.9)),
            rng.integers(int(size * 0.05), int(size * 0.12)),
            -40,
        )
    else:
        x = rng.integers(int(size * 0.1), int(size * 0.8))
        y = rng.integers(int(size * 0.1), int(size * 0.8))
        w = rng.integers(int(size * 0.08), int(size * 0.18))
        h = rng.integers(int(size * 0.08), int(size * 0.18))
        cv2.rectangle(img, (int(x), int(y)), (int(x + w), int(y + h)), (195, 205, 210), -1)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--n", type=int, default=150, help="плиток на клас")
    parser.add_argument("--size", type=int, default=256, help="сторона плитки, px")
    parser.add_argument("--out", type=Path, default=Path("data/tiles"), help="тека датасету")
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--force", action="store_true", help="перезаписати наявні плитки")
    args = parser.parse_args()

    rng = np.random.default_rng(args.seed)
    for cls in ("crater", "background"):
        out = args.out / cls
        existing = list(out.glob("*.png"))
        if existing and not args.force:
            print(f"{cls}: {len(existing)} плиток уже є — пропускаю (--force щоб перезаписати)")
            continue
        out.mkdir(parents=True, exist_ok=True)
        for i in range(args.n):
            img = terrain(rng, args.size)
            (draw_crater if cls == "crater" else draw_background)(img, rng)
            img += rng.normal(0, 3, img.shape)
            cv2.imwrite(
                str(out / f"{cls}_{i + 1:03d}.png"),
                np.clip(img, 0, 255).astype(np.uint8),
            )
        print(f"{cls}: {args.n} плиток -> {out}")


if __name__ == "__main__":
    main()
