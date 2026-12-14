"""Аудит YOLO-датасету: manifest, якість розмітки, перекриття між split-ами.

Що робить:
1. `out/manifest.csv` — один рядок на зображення: split, серія (за ім'ям),
   розмір, кількість рамок, медіанна сторона рамки в пікселях.
2. `out/label_issues.csv` — биті рядки, рамки за межами кадру, крихітні
   рамки, дублікати (IoU > 0.9 в одному кадрі).
3. `out/overlaps.csv` — пари зображень, що показують ту саму ділянку
   (ORB-ознаки + RANSAC). Імена файлів тут не допомагають: `134_loc` і
   `location_62` — різні серії, але одна місцевість.
4. Компоненти зв'язності за перекриттями -> колонка `group` у manifest.
   Додатково зшиваються файли з однаковими `lat..._lon...` в імені: це та
   сама ділянка в інший рік (2022-пари до плиток 2026), і ORB її не впізнає.
   За колонкою `group` робиться grouped split (`grouped_split.py`).

Приклад:
    python audit.py --src ../04-transfer/data/roboflow_raw
    python audit.py --min-inliers 40     # суворіший поріг перекриття
"""
from __future__ import annotations

import argparse
import csv
import os
import re
import time
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import cv2
import numpy as np

SPLITS = ("train", "valid", "test")
MAX_SIDE = 800       # для ORB зображення зменшуються до цієї сторони
TINY_PX = 4          # рамка вужча за 4 px у вихідному кадрі — підозріла
DUP_IOU = 0.9


def series(name: str) -> str:
    """Серія за ім'ям файлу Roboflow (до `_png.rf...`)."""
    stem = re.sub(r"_(png|jpg|jpeg)\.rf\..*$", "", name)
    if stem.startswith("-2026-04-28"):
        return "qgis_2026-04-28"
    if re.fullmatch(r"\d+[_-]loc", stem):
        return "loc"
    if stem.startswith("craters-YES"):
        return "tiles_yes"
    if stem.startswith("craters-NO_2022pair"):
        return "neg_temporal"
    if stem.startswith("craters-NO_surface"):
        return "neg_surface"
    return stem.split("_")[0].lower()   # location, screenshot


def geo_key(name: str) -> str | None:
    m = re.search(r"lat(\d+-\d+)_lon(\d+-\d+)", name)
    return m.group(0) if m else None


def read_labels(path: Path) -> tuple[list[list[float]], list[str]]:
    boxes, bad = [], []
    if not path.exists():
        return boxes, ["no_label_file"]
    for i, line in enumerate(path.read_text().splitlines(), 1):
        if not line.strip():
            continue
        parts = line.split()
        try:
            vals = [float(v) for v in parts]
        except ValueError:
            bad.append(f"line {i}: not numbers")
            continue
        if len(vals) != 5:   # полігони Roboflow тут не очікуються
            bad.append(f"line {i}: {len(vals)} values")
            continue
        boxes.append(vals)
    return boxes, bad


def iou(a: list[float], b: list[float]) -> float:
    """IoU для (cx, cy, w, h) у частках."""
    ax1, ay1, ax2, ay2 = a[0] - a[2] / 2, a[1] - a[3] / 2, a[0] + a[2] / 2, a[1] + a[3] / 2
    bx1, by1, bx2, by2 = b[0] - b[2] / 2, b[1] - b[3] / 2, b[0] + b[2] / 2, b[1] + b[3] / 2
    iw, ih = max(0.0, min(ax2, bx2) - max(ax1, bx1)), max(0.0, min(ay2, by2) - max(ay1, by1))
    inter = iw * ih
    union = a[2] * a[3] + b[2] * b[3] - inter
    return inter / union if union > 0 else 0.0


def label_issues(boxes: list[list[float]], w: int, h: int) -> list[str]:
    out = []
    for i, (_, cx, cy, bw, bh) in enumerate(boxes):
        if bw <= 0 or bh <= 0:
            out.append(f"box {i}: zero size")
        if cx - bw / 2 < -0.01 or cy - bh / 2 < -0.01 or cx + bw / 2 > 1.01 or cy + bh / 2 > 1.01:
            out.append(f"box {i}: outside image")
        if 0 < min(bw * w, bh * h) < TINY_PX:
            out.append(f"box {i}: tiny {bw * w:.1f}x{bh * h:.1f} px")
    for i in range(len(boxes)):
        for j in range(i + 1, len(boxes)):
            if iou(boxes[i][1:], boxes[j][1:]) > DUP_IOU:
                out.append(f"box {i}~{j}: duplicate")
    return out


def orb_features(path: Path, n: int) -> tuple[tuple[int, int], np.ndarray, np.ndarray | None]:
    """(h, w) оригіналу + координати й дескриптори ORB на зменшеній копії."""
    gray = cv2.imread(str(path), cv2.IMREAD_GRAYSCALE)
    shape = gray.shape
    k = MAX_SIDE / max(shape)
    if k < 1:
        gray = cv2.resize(gray, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
    kps, desc = cv2.ORB_create(n).detectAndCompute(gray, None)
    return shape, np.float32([kp.pt for kp in kps]), desc


def overlap_inliers(fa, fb, matcher) -> int:
    """Кількість RANSAC-inliers подібності; 0, якщо перетворення вироджене.

    Вироджений випадок — усі збіги сходяться в одну точку (масштаб ≈ 0):
    так ORB «знаходить» схожість між двома однорідними полями.
    """
    (pa, da), (pb, db) = fa, fb
    if da is None or db is None or len(da) < 10 or len(db) < 10:
        return 0
    good = [m[0] for m in matcher.knnMatch(da, db, k=2)
            if len(m) == 2 and m[0].distance < 0.75 * m[1].distance]
    if len(good) < 10:
        return 0
    src = pa[[m.queryIdx for m in good]]
    dst = pb[[m.trainIdx for m in good]]
    M, mask = cv2.estimateAffinePartial2D(src, dst, method=cv2.RANSAC, ransacReprojThreshold=5)
    if M is None:
        return 0
    scale = float(np.hypot(M[0, 0], M[0, 1]))
    keep = mask.ravel().astype(bool)
    spread = len({(round(x / 8), round(y / 8)) for x, y in dst[keep]})
    if not 0.25 < scale < 4 or spread < 10:
        return 0
    return int(keep.sum())


def components(n: int, edges: list[tuple[int, int]]) -> list[int]:
    parent = list(range(n))

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for a, b in edges:
        parent[find(a)] = find(b)
    return [find(i) for i in range(n)]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", type=Path, default=Path("../04-transfer/data/roboflow_raw"))
    ap.add_argument("--out", type=Path, default=Path("out"))
    ap.add_argument("--features", type=int, default=500)
    ap.add_argument("--min-inliers", type=int, default=25,
                    help="скільки RANSAC-inliers вважати спільною ділянкою")
    ap.add_argument("--workers", type=int, default=os.cpu_count() or 4)
    args = ap.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)

    items = [(s, p) for s in SPLITS for p in sorted((args.src / s / "images").glob("*.*"))
             if p.suffix.lower() in {".jpg", ".jpeg", ".png"}]
    if not items:
        raise SystemExit(f"{args.src}: немає {{train,valid,test}}/images")

    t0 = time.time()
    with ThreadPoolExecutor(args.workers) as pool:
        feats = list(pool.map(lambda it: orb_features(it[1], args.features), items))
    print(f"ORB: {len(items)} зображень за {time.time() - t0:.0f} с")

    rows, issues = [], []
    for (split, img), ((h, w), _, _) in zip(items, feats):
        boxes, bad = read_labels(args.src / split / "labels" / f"{img.stem}.txt")
        for msg in bad + label_issues(boxes, w, h):
            issues.append({"file": img.name, "split": split, "issue": msg})
        sides = [min(b[3] * w, b[4] * h) for b in boxes]
        rows.append({
            "file": img.name, "split": split, "series": series(img.name),
            "width": w, "height": h, "n_boxes": len(boxes),
            "median_box_px": round(float(np.median(sides)), 1) if sides else "",
        })

    def row_pairs(i: int) -> list[tuple[int, int, int]]:
        matcher = cv2.BFMatcher(cv2.NORM_HAMMING)
        out = []
        for j in range(i + 1, len(items)):
            n = overlap_inliers(feats[i][1:], feats[j][1:], matcher)
            if n >= args.min_inliers:
                out.append((i, j, n))
        return out

    t0 = time.time()
    with ThreadPoolExecutor(args.workers) as pool:
        pairs = [p for chunk in pool.map(row_pairs, range(len(items))) for p in chunk]
    print(f"Пари: {len(items) * (len(items) - 1) // 2} перевірено за {time.time() - t0:.0f} с, "
          f"перекриттів: {len(pairs)}")

    by_geo = defaultdict(list)
    for k, (_, img) in enumerate(items):
        if key := geo_key(img.name):
            by_geo[key].append(k)
    geo_edges = [(ks[0], k) for ks in by_geo.values() for k in ks[1:]]
    roots = components(len(items), [(i, j) for i, j, _ in pairs] + geo_edges)
    gid = {r: k for k, r in enumerate(sorted(set(roots), key=roots.index))}
    for row, r in zip(rows, roots):
        row["group"] = f"g{gid[r]:04d}"

    _write(args.out / "manifest.csv", rows)
    _write(args.out / "label_issues.csv", issues, ["file", "split", "issue"])
    _write(args.out / "overlaps.csv", [
        {"a": rows[i]["file"], "a_split": rows[i]["split"],
         "b": rows[j]["file"], "b_split": rows[j]["split"], "inliers": n}
        for i, j, n in sorted(pairs, key=lambda p: -p[2])
    ], ["a", "a_split", "b", "b_split", "inliers"])

    # ---- підсумок -------------------------------------------------------
    print("\nЗображень / рамок / порожніх по split:")
    for s in SPLITS:
        rs = [r for r in rows if r["split"] == s]
        print(f"  {s:<6} {len(rs):4d} img  {sum(r['n_boxes'] for r in rs):5d} box  "
              f"{sum(r['n_boxes'] == 0 for r in rs):3d} empty")
    print("Проблем розмітки:", len(issues), dict(Counter(i["issue"].split(":")[-1].split()[0] for i in issues)))

    split_of = {i: rows[i]["split"] for i in range(len(rows))}
    leaked = defaultdict(set)
    for i, j, _ in pairs:
        if split_of[i] != split_of[j]:
            for k in (i, j):
                if split_of[k] != "train":
                    leaked[split_of[k]].add(k)
    for s in ("valid", "test"):
        n = sum(r["split"] == s for r in rows)
        print(f"Витік: {len(leaked[s])}/{n} {s}-зображень мають спільну ділянку з іншим split")

    sizes = Counter(roots)
    print(f"Груп: {len(sizes)}, найбільша: {max(sizes.values())} зображень, "
          f"одиночок: {sum(v == 1 for v in sizes.values())}")


def _write(path: Path, rows: list[dict], fields: list[str] | None = None) -> None:
    fields = fields or list(rows[0].keys())
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows(rows)


if __name__ == "__main__":
    main()
