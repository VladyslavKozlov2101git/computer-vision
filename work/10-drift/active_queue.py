"""Активне навчання: черга на розмітку й оцінка стратегій відбору.

Читає `out/detections.csv` та `out/images.csv` з `monitor.py`, відбирає pool
(за замовчуванням `test`) і:
1. Ранжує кадри стратегіями least_conf / entropy / diverse / random і міряє,
   яку частку помилок (FP+FN при робочому порозі) ловить бюджет 20/30/50 % кадрів.
   Це оцінка на розміченому pool: у проді ми бачимо лише score.
2. Формує чергу з топ-N невпевнених передбачень (conf у [lo, hi), найвища
   двійкова ентропія першою) — кропи `out/queue/q001.jpg …`,
   `out/queue.csv` і монтаж `out/active_queue.png`.

Приклад:
    python active_queue.py --split test --n 50
    python active_queue.py --selftest
"""
from __future__ import annotations

import argparse
import csv
import shutil
from pathlib import Path

import cv2
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np

HERE = Path(__file__).resolve().parent
GROUPED = HERE.parent / "07-data" / "data" / "grouped"
BUDGETS = [0.2, 0.3, 0.5]


def write_csv(path: Path, rows: list[dict], fields: list[str] | None = None) -> None:
    if not rows:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fields or list(rows[0]))
        w.writeheader()
        w.writerows(rows)


def read_csv(path: Path) -> list[dict]:
    with path.open(newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def binary_entropy(p: float) -> float:
    p = min(max(float(p), 1e-9), 1 - 1e-9)
    return -(p * np.log2(p) + (1 - p) * np.log2(1 - p))


def image_paths() -> dict[str, Path]:
    out = {}
    for folder in ("train", "valid", "test"):
        d = GROUPED / folder / "images"
        if d.is_dir():
            for p in d.iterdir():
                if p.is_file():
                    out[p.name] = p
    return out


def diversity_order(rows: list[dict]) -> list[int]:
    """Жадібний farthest-first у стандартизованому просторі ознак кадру."""
    feats = np.array([[
        float(r["brightness"]), float(r["contrast"]), float(r["sharpness"]),
        float(r["edge_density"]), float(r["saturation"]),
        np.log1p(float(r["width"])), np.log1p(float(r["height"])),
    ] for r in rows], float)
    mu, sd = feats.mean(0), feats.std(0) + 1e-9
    z = (feats - mu) / sd
    # старт — найвіддаленіший від центру кадр, далі — максимальна мінімальна відстань
    first = int(np.argmax(np.linalg.norm(z - z.mean(0), axis=1)))
    chosen = [first]
    dist = np.linalg.norm(z - z[first], axis=1)
    while len(chosen) < len(rows):
        nxt = int(np.argmax(dist))
        if dist[nxt] < 0:
            break
        chosen.append(nxt)
        dist = np.minimum(dist, np.linalg.norm(z - z[nxt], axis=1))
    return chosen


def rankings(rows: list[dict], detections: list[dict]) -> dict[str, list[int]]:
    by_file: dict[str, list[float]] = {}
    for d in detections:
        by_file.setdefault(d["file"], []).append(float(d["conf"]))
    least, entropy = [], []
    for i, r in enumerate(rows):
        confs = by_file.get(r["file"], [])
        if confs:
            least.append((1.0 - max(confs), i))
            entropy.append((max(binary_entropy(c) for c in confs), i))
        else:
            least.append((1.0, i))
            entropy.append((1.0, i))
    return {
        "least_conf": [i for _, i in sorted(least, key=lambda t: (-t[0], rows[t[1]]["file"]))],
        "entropy": [i for _, i in sorted(entropy, key=lambda t: (-t[0], rows[t[1]]["file"]))],
        "diverse": diversity_order(rows),
    }


def evaluate(rows: list[dict], order_by_strategy: dict[str, list[int]], rng: np.random.Generator) -> list[dict]:
    errors = np.array([int(r["FP"]) + int(r["FN"]) for r in rows])
    total_err = int(errors.sum())
    err_imgs = int((errors > 0).sum())
    out = []
    for frac in BUDGETS:
        k = max(1, int(round(frac * len(rows))))
        for name, order in order_by_strategy.items():
            picked = np.array(order[:k], int)
            cap = int(errors[picked].sum())
            cap_img = int((errors[picked] > 0).sum())
            out.append({
                "budget": frac, "budget_images": k, "strategy": name,
                "errors_captured": cap, "errors_total": total_err,
                "error_capture": round(cap / total_err, 3) if total_err else 0,
                "error_capture_std": 0.0,
                "error_images_captured": cap_img, "error_images_total": err_imgs,
                "error_image_capture": round(cap_img / err_imgs, 3) if err_imgs else 0,
                "error_image_capture_std": 0.0,
            })
        n = len(rows)
        caps, cap_imgs = [], []
        for _ in range(200):
            picked = rng.choice(n, size=k, replace=False)
            caps.append(errors[picked].sum())
            cap_imgs.append((errors[picked] > 0).sum())
        out.append({
            "budget": frac, "budget_images": k, "strategy": "random",
            "errors_captured": round(float(np.mean(caps)), 1), "errors_total": total_err,
            "error_capture": round(float(np.mean(caps)) / total_err, 3) if total_err else 0,
            "error_capture_std": round(float(np.std(caps)) / total_err, 3) if total_err else 0,
            "error_images_captured": round(float(np.mean(cap_imgs)), 1), "error_images_total": err_imgs,
            "error_image_capture": round(float(np.mean(cap_imgs)) / err_imgs, 3) if err_imgs else 0,
            "error_image_capture_std": round(float(np.std(cap_imgs)) / err_imgs, 3) if err_imgs else 0,
        })
    return out


def crop_around(img: np.ndarray, box: tuple[float, float, float, float], size: int = 224, pad: float = 1.0) -> tuple[np.ndarray, tuple[int, int, int, int]]:
    """Квадратний кроп із контекстом (pad=1.0 ≈ 3 сторони рамки), сірі поля за краєм."""
    h, w = img.shape[:2]
    x1, y1, x2, y2 = box
    cx, cy = int(round((x1 + x2) / 2)), int(round((y1 + y2) / 2))
    md = max(x2 - x1, y2 - y1)
    r = int(md / 2 + md * pad) + 8
    padded = cv2.copyMakeBorder(img, r, r, r, r, cv2.BORDER_CONSTANT, value=(128, 128, 128))
    patch = padded[cy:cy + 2 * r, cx:cx + 2 * r]
    out = cv2.resize(patch, (size, size), interpolation=cv2.INTER_AREA)
    s = size / (2 * r)
    bx1, by1 = (x1 - (cx - r)) * s, (y1 - (cy - r)) * s
    bx2, by2 = (x2 - (cx - r)) * s, (y2 - (cy - r)) * s
    return out, (int(round(bx1)), int(round(by1)), int(round(bx2)), int(round(by2)))


def selftest() -> None:
    assert abs(binary_entropy(0.5) - 1.0) < 1e-9
    assert binary_entropy(0.01) < 0.1
    rows = [
        {"file": "a", "brightness": 0.1, "contrast": 0.1, "sharpness": 0.1, "edge_density": 0.1,
         "saturation": 0.1, "width": 10, "height": 10, "FP": 0, "FN": 0},
        {"file": "b", "brightness": 0.9, "contrast": 0.9, "sharpness": 0.9, "edge_density": 0.9,
         "saturation": 0.9, "width": 90, "height": 90, "FP": 1, "FN": 0},
    ]
    order = diversity_order(rows)
    assert sorted(order) == [0, 1]
    print("selftest ok")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--split", default="test")
    ap.add_argument("--lo", type=float, default=0.15, help="нижня межа невпевнених передбачень для кропів")
    ap.add_argument("--hi", type=float, default=0.45, help="верхня межа (нижче робочого 0.45)")
    ap.add_argument("--n", type=int, default=50)
    ap.add_argument("--crop", type=int, default=224)
    ap.add_argument("--pad", type=float, default=1.0)
    ap.add_argument("--out", type=Path, default=HERE / "out")
    ap.add_argument("--seed", type=int, default=0)
    ap.add_argument("--selftest", action="store_true")
    args = ap.parse_args()
    if args.selftest:
        return selftest()

    out = args.out
    img_csv, det_csv = out / "images.csv", out / "detections.csv"
    if not img_csv.exists() or not det_csv.exists():
        raise SystemExit("немає out/images.csv / out/detections.csv — спершу `python monitor.py`")
    all_images = read_csv(img_csv)
    all_dets = read_csv(det_csv)
    rows = [r for r in all_images if r["split"] == args.split]
    if not rows:
        raise SystemExit(f"у {img_csv} немає split={args.split}")
    dets = [d for d in all_dets if d["split"] == args.split]

    orders = rankings(rows, dets)
    ev = evaluate(rows, orders, np.random.default_rng(args.seed))
    write_csv(out / "active_eval.csv", ev)

    for frac in BUDGETS:
        print(f"\nБюджет {int(frac * 100)}% ({max(1, round(frac * len(rows)))} з {len(rows)} кадрів "
              f"{args.split}): частка помилок FP+FN, яку ловить відбір")
        print(f"{'strategy':<12}{'error_capture':>15}{'error_images':>15}")
        for r in [x for x in ev if abs(x['budget'] - frac) < 1e-9]:
            print(f"{r['strategy']:<12}{r['error_capture']:>9.3f} ± {r['error_capture_std']:<4.3f}"
                  f"{r['error_image_capture']:>9.3f} ± {r['error_image_capture_std']:<4.3f}")

    # Черга на розмітку: невпевнені передбачення [lo, hi), найвища ентропія першою
    ambig = [d for d in dets if args.lo <= float(d["conf"]) < args.hi]
    ambig.sort(key=lambda d: (-binary_entropy(float(d["conf"])), d["file"],
                              float(d["x1"]), float(d["y1"])))
    ambig = ambig[:args.n]
    qdir = out / "queue"
    if qdir.exists():
        shutil.rmtree(qdir)
    qdir.mkdir(parents=True)
    paths = image_paths()
    queue_rows, thumbs = [], []
    for rank, d in enumerate(ambig, 1):
        p = paths.get(d["file"])
        if p is None:
            continue
        img = cv2.imread(str(p))
        if img is None:
            continue
        box = (float(d["x1"]), float(d["y1"]), float(d["x2"]), float(d["y2"]))
        patch, bpx = crop_around(img, box, args.crop, args.pad)
        fname = f"q{rank:03d}.jpg"
        cv2.imwrite(str(qdir / fname), patch)
        queue_rows.append({
            "rank": rank, "crop": fname, "file": d["file"], "series": d["series"],
            "conf": round(float(d["conf"]), 3), "entropy": round(binary_entropy(float(d["conf"])), 3),
            "x1": round(box[0], 1), "y1": round(box[1], 1), "x2": round(box[2], 1), "y2": round(box[3], 1),
        })
        if len(thumbs) < 12:
            v = patch.copy()
            cv2.rectangle(v, (bpx[0], bpx[1]), (bpx[2], bpx[3]), (40, 40, 255), 1)
            thumbs.append((v, queue_rows[-1]))
    write_csv(out / "queue.csv", queue_rows)

    if thumbs:
        fig, axes = plt.subplots(3, 4, figsize=(9.6, 7.6))
        for ax, (im, meta) in zip(axes.flat, thumbs):
            ax.imshow(cv2.cvtColor(im, cv2.COLOR_BGR2RGB))
            ax.set_title(f"#{meta['rank']}  conf {meta['conf']:.2f}  {meta['series']}", fontsize=8)
            ax.axis("off")
        for ax in list(axes.flat)[len(thumbs):]:
            ax.axis("off")
        fig.suptitle(f"Черга на розмітку ({args.split}, conf ∈ [{args.lo}, {args.hi}), за ентропією): топ-12 із {len(queue_rows)}", fontsize=11)
        plt.tight_layout()
        plt.savefig(out / "active_queue.png", dpi=120)
        plt.close(fig)
    print(f"\nчерга: {len(queue_rows)} кропів у {qdir}, метадані {out / 'queue.csv'}, "
          f"оцінка стратегій {out / 'active_eval.csv'}")


if __name__ == "__main__":
    main()
