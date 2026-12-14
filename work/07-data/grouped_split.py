"""Grouped split: цілі групи (ділянки) потрапляють лише в один split.

Читає `out/manifest.csv` з `audit.py`, розкладає групи по train/valid/test
так, щоб частки зображень були близькі до `--ratios`, і збирає новий
YOLO-датасет із жорсткими посиланнями (без копіювання гігабайтів).

Приклад:
    python grouped_split.py                       # за колонкою group
    python grouped_split.py --by series           # тест = цілі серії зйомки
    python grouped_split.py --ratios 0.7 0.2 0.1 --seed 1
"""
from __future__ import annotations

import argparse
import csv
import os
import random
import shutil
from collections import Counter, defaultdict
from pathlib import Path

SPLITS = ("train", "valid", "test")


def assign(groups: dict[str, int], ratios: tuple[float, ...], seed: int) -> dict[str, str]:
    """Великі групи — першими, кожна в split із найбільшим недобором.

    Порядок однакових за розміром груп перемішується seed-ом, тож різні seed
    дають різні, але відтворювані розбиття.
    """
    order = list(groups)
    random.Random(seed).shuffle(order)
    order.sort(key=lambda g: -groups[g])
    total = sum(groups.values())
    filled = dict.fromkeys(SPLITS, 0)
    out = {}
    for g in order:
        split = max(SPLITS, key=lambda s: ratios[SPLITS.index(s)] * total - filled[s])
        out[g] = split
        filled[split] += groups[g]
    return out


def link(src: Path, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    try:
        os.link(src, dst)
    except OSError:          # інший диск або FS без hardlink
        shutil.copy2(src, dst)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", type=Path, default=Path("../04-transfer/data/roboflow_raw"))
    ap.add_argument("--manifest", type=Path, default=Path("out/manifest.csv"))
    ap.add_argument("--overlaps", type=Path, default=Path("out/overlaps.csv"))
    ap.add_argument("--dst", type=Path, default=Path("data/grouped"))
    ap.add_argument("--by", default="group", help="колонка manifest для групування")
    ap.add_argument("--ratios", type=float, nargs=3, default=(0.75, 0.15, 0.10))
    ap.add_argument("--seed", type=int, default=42)
    args = ap.parse_args()

    rows = list(csv.DictReader(args.manifest.open(encoding="utf-8")))
    sizes = Counter(r[args.by] for r in rows)
    split_of_group = assign(sizes, tuple(args.ratios), args.seed)

    # Старе розбиття з іншим seed лишило б файли в «чужих» split — чистимо,
    # але лише теку, яку створив цей скрипт (є data.yaml).
    if args.dst.exists():
        if not (args.dst / "data.yaml").exists():
            raise SystemExit(f"{args.dst} існує і не схожа на результат grouped_split.py")
        shutil.rmtree(args.dst)
    args.dst.mkdir(parents=True)
    (args.dst / "data.yaml").write_text(
        f"path: {args.dst.resolve().as_posix()}\n"
        "train: train/images\nval: valid/images\ntest: test/images\n"
        "names:\n  0: Kupiansk_Craters\n",
        encoding="utf-8",
    )

    for r in rows:
        r["old_split"], r["split"] = r["split"], split_of_group[r[args.by]]
        name = Path(r["file"])
        link(args.src / r["old_split"] / "images" / name, args.dst / r["split"] / "images" / name)
        label = args.src / r["old_split"] / "labels" / f"{name.stem}.txt"
        if label.exists():
            link(label, args.dst / r["split"] / "labels" / label.name)

    # Перевірка 1: жодна група не розірвана між split-ами.
    seen = defaultdict(set)
    for r in rows:
        seen[r[args.by]].add(r["split"])
    torn = [g for g, s in seen.items() if len(s) > 1]
    assert not torn, f"групи в кількох split: {torn[:5]}"

    # Перевірка 2: чи перетинає якась пара з overlaps.csv межу split-ів.
    # Для --by group це неможливо за побудовою; для --by series — цілком:
    # різні серії знімали ту саму місцевість.
    new_split = {r["file"]: r["split"] for r in rows}
    pairs = list(csv.DictReader(args.overlaps.open(encoding="utf-8")))
    leaks = [p for p in pairs if new_split[p["a"]] != new_split[p["b"]]]

    out_manifest = args.manifest.with_name("manifest_split.csv")
    with out_manifest.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)

    print(f"Групування за '{args.by}': {len(sizes)} груп, seed {args.seed}")
    print(f"{'split':<6} {'img':>5} {'box':>6} {'empty':>6} {'груп':>5}  з яких були у старому")
    for s in SPLITS:
        rs = [r for r in rows if r["split"] == s]
        was = Counter(r["old_split"] for r in rs)
        print(f"{s:<6} {len(rs):5d} {sum(int(r['n_boxes']) for r in rs):6d} "
              f"{sum(r['n_boxes'] == '0' for r in rs):6d} {len({r[args.by] for r in rs}):5d}  {dict(was)}")
    print(f"Витоків між split: {len(leaks)} із {len(pairs)} пар перекриття")
    for p in leaks[:5]:
        print(f"  ! {p['a'][:28]} ({new_split[p['a']]}) ~ {p['b'][:28]} ({new_split[p['b']]}), inliers {p['inliers']}")
    print(f"Датасет: {args.dst / 'data.yaml'}, manifest: {out_manifest}")


if __name__ == "__main__":
    main()
