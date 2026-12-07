"""Генерує синтетичні плитки 512x512 у data/tiles/{crater,background}.
Запуск з теки 01-images:  python make_tiles.py
Замініть їх власними знімками, коли вони будуть. Фіксований seed = відтворювано.
"""
from pathlib import Path

import cv2
import numpy as np

SIZE, N = 512, 5
rng = np.random.default_rng(42)


def terrain(dark):
    """Фон: згладжений шум + дрібне зерно, у вузькому діапазоні яскравості."""
    base = cv2.GaussianBlur(rng.normal(0, 1, (SIZE, SIZE)).astype(np.float32), (0, 0), 40)
    base = (base - base.min()) / (np.ptp(base) + 1e-9)
    lo, hi = (40, 110) if dark else (90, 190)  # вузький діапазон -> є що розтягувати
    g = lo + base * (hi - lo) + rng.normal(0, 4, (SIZE, SIZE))
    tint = np.array([0.85, 1.0, 0.9], np.float32)  # зеленкуватий відтінок (BGR)
    return np.clip(g[..., None] * tint, 0, 255).astype(np.float32)


def blob(img, cx, cy, r, dv, soft=0.35):
    """М'яка пляма: dv>0 світліша, dv<0 темніша."""
    yy, xx = np.ogrid[:SIZE, :SIZE]
    d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / r
    img += (dv * np.exp(-(d ** 2) / (2 * soft ** 2)))[..., None]


def crater(img):
    cx, cy = rng.integers(120, SIZE - 120, 2)
    r = rng.integers(25, 55)
    blob(img, cx - r * 0.25, cy - r * 0.25, r, -55)            # темна чаша
    blob(img, cx + r * 0.9, cy + r * 0.9, r * 0.8, 45, 0.3)    # світла сторона вала


def decoy(img):
    """Пастки для порогу: тінь куща, дах."""
    x, y = rng.integers(40, SIZE - 80, 2)
    blob(img, x, y, rng.integers(15, 30), -45)
    x, y = rng.integers(40, SIZE - 80, 2)
    w, h = rng.integers(20, 40, 2)
    cv2.rectangle(img, (int(x), int(y)), (int(x + w), int(y + h)), (200, 205, 210), -1)


for cls in ("crater", "background"):
    out = Path("data/tiles") / cls
    out.mkdir(parents=True, exist_ok=True)
    for i in range(N):
        img = terrain(dark=(i % 2 == 0))
        for _ in range(rng.integers(1, 3) if cls == "crater" else 0):
            crater(img)
        decoy(img)
        img += rng.normal(0, 3, img.shape)
        cv2.imwrite(str(out / f"{cls}_{i + 1:02d}.png"), np.clip(img, 0, 255).astype(np.uint8))
    print(cls, len(list(out.glob("*.png"))), "tiles")
