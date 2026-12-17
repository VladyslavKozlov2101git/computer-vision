"""Зведена таблиця методів і вибір релізу: формат моделі × розмір плитки.

Для кожної пари (fp32 / int8_static) × (повний кадр / плитка N):
  - на val обирається поріг conf за F1;
  - на test звітується P/R/F1 з цим порогом, окремо — серія `location`
    (кадри 4225×2509, 74 % усіх пропусків заняття 08);
  - ΔF1 до «fp32, повний кадр» — парний bootstrap за кадрами.

Реліз — конфігурація з найкращим F1 на VAL (test у виборі не бере участі).
Разом із нею зберігається профіль confidence на val: із ним `scene.py`
порівнює кожен новий знімок.

Виходи: out/methods.csv, out/release.json

Приклад:
    python compare.py
    python compare.py --tiles 0 1280 --formats fp32
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import sys
import time
from pathlib import Path

import cv2
import numpy as np

from scene import HERE, OVERLAP, conf_profile, detect

sys.path.insert(0, str(HERE.parent / "11-edge"))
from benchmark import (GROUPED, MANIFEST, THRESHOLDS, bootstrap, check_det_dataset, counts,  # noqa: E402
                       f1_of, gt_boxes, list_images, match, prf, write_csv)
from detector import Detector  # noqa: E402

OUT = HERE / "out"


def evaluate(det: Detector, paths: list[Path], tile: int) -> tuple[list, np.ndarray, np.ndarray]:
    """(кадри для counts(), усі conf, секунди детекції по кадрах)."""
    frames, confs, sec = [], [], []
    for p in paths:
        img = cv2.imread(str(p))
        t0 = time.perf_counter()
        boxes, conf, _ = detect(det, img, tile, 0.05)
        sec.append(time.perf_counter() - t0)
        is_tp, gt_conf = match(boxes, conf, gt_boxes(p, img.shape[1], img.shape[0]))
        frames.append((conf, is_tp, gt_conf))
        confs.append(conf)
    return frames, np.concatenate(confs), np.array(sec)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--formats", nargs="+", default=["fp32", "int8_static"])
    ap.add_argument("--tiles", type=int, nargs="+", default=[0, 640, 960, 1280, 1600, 2500], help="0 — повний кадр")
    args = ap.parse_args()

    data = check_det_dataset(str(GROUPED))
    val, test = list_images(data, "val"), list_images(data, "test")
    series = {r["file"]: r["series"] for r in csv.DictReader(MANIFEST.open(encoding="utf-8"))}
    loc = np.array([series[p.name] == "location" for p in test])

    rows, base, best = [], None, None
    for fmt in args.formats:
        model = HERE.parent / "11-edge" / "models" / f"{fmt}.onnx"
        if not model.exists():
            raise SystemExit(f"немає {model} — спершу заняття 11 (`python export.py`)")
        det = Detector(model)
        for tile in args.tiles:
            fv, cv_, _ = evaluate(det, val, tile)
            conf = max(THRESHOLDS, key=lambda t: f1_of(counts(fv, t)))
            f1_val = f1_of(counts(fv, conf))
            ft, _, sec = evaluate(det, test, tile)
            c = counts(ft, conf)
            base = c if base is None else base
            lo, hi = bootstrap(base, c)
            p, r, f1 = prf(*c.sum(0))
            _, rl, f1l = prf(*c[loc].sum(0))
            rows.append({"format": fmt, "tile": tile or "full", "conf": float(conf), "val_F1": round(f1_val, 3),
                         "P": round(p, 3), "R": round(r, 3), "F1": round(f1, 3),
                         "dF1_lo": round(lo, 3), "dF1_hi": round(hi, 3),
                         "loc_R": round(rl, 3), "loc_F1": round(f1l, 3), "rest_F1": round(f1_of(c[~loc]), 3),
                         "loc_sec": round(float(np.median(sec[loc])), 3)})
            print(rows[-1], flush=True)
            if best is None or f1_val > best[0]:
                best = (f1_val, fmt, tile, float(conf), conf_profile(cv_, conf), model)
    write_csv(OUT / "methods.csv", rows)

    _, fmt, tile, conf, profile, model = best
    sha = hashlib.sha256(model.read_bytes()).hexdigest()
    release = {"version": f"{fmt}-t{tile or 'full'}-c{conf:.2f}-{sha[:8]}",
               "model": model.relative_to(HERE.parent).as_posix(), "sha256": sha,
               "tile": tile, "overlap": OVERLAP, "conf": conf, "reference": profile}
    (OUT / "release.json").write_text(json.dumps(release, ensure_ascii=False, indent=2), encoding="utf-8")
    print("реліз (найкращий F1 на val):", release["version"])


if __name__ == "__main__":
    main()
