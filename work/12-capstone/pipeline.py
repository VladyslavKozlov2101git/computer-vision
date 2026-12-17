"""Наскрізний пайплайн курсу: шість етапів, їхні артефакти й перевірка чисел.

    python pipeline.py status            # що є, чого немає, що застаріло
    python pipeline.py run               # виконати лише відсутні й застарілі етапи
    python pipeline.py run --from deploy # примусово від етапу й далі
    python pipeline.py run --dry-run     # показати команди, нічого не запускати
    python pipeline.py verify            # звірити CSV занять 07–12 з expected.csv
    python pipeline.py lock              # зафіксувати sha256 входів для наявних артефактів
    python pipeline.py manifest          # out/manifest.json: git, пакети, sha256

Етап — це команди + файли, які він зобов'язаний створити. Після виконання
етапу sha256 його входів (виходів етапів із `needs`) записується в
out/lock.json; етап застарів, якщо ВМІСТ входу відтоді змінився. Час файлу, як
у make, тут не годиться: перезапуск `grouped_split.py` з тим самим seed дає той
самий split, але новий mtime — і пайплайн даремно перенавчав би модель.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import platform
import subprocess
import sys
from importlib.metadata import PackageNotFoundError, version
from pathlib import Path

HERE = Path(__file__).resolve().parent
WORK = HERE.parent
BEST = "08-finetune/runs/grouped_C_s0/weights/best.pt"

# назва → (тека запуску, команди, виходи, від яких етапів залежить)
STAGES: dict[str, tuple[str, list[str], list[str], list[str]]] = {
    "data": ("04-transfer", [], ["04-transfer/data/roboflow_raw"], []),     # вручну: експорт Roboflow v16
    "labels": ("07-data", ["audit.py", "grouped_split.py"],
               ["07-data/out/label_issues.csv", "07-data/out/manifest_split.csv"], ["data"]),
    "train": ("08-finetune", ["train.py --mode C --data grouped --seed 0"], [BEST], ["labels"]),
    "validate": ("08-finetune", ["evaluate.py --weights runs/grouped_C_s0/weights/best.pt --split val",
                                 "evaluate.py --weights runs/grouped_C_s0/weights/best.pt --split test --conf 0.25"],
                 ["08-finetune/out/grouped_C_s0_val_metrics.csv", "08-finetune/out/grouped_C_s0_test_metrics.csv"],
                 ["train"]),
    "deploy": ("11-edge", ["export.py", "benchmark.py", "../12-capstone/compare.py"],
               ["11-edge/models/int8_static.onnx", "11-edge/out/benchmark.csv", "12-capstone/out/release.json"],
               ["train"]),
    "monitor": ("10-drift", ["monitor.py --splits val test --baseline val --current test"],
                ["10-drift/out/monitor_metrics.csv", "10-drift/out/drift_summary.csv"], ["train"]),
}
LOCK = HERE / "out" / "lock.json"
OK, MISSING, STALE, UNLOCKED = "ok", "немає", "застаріло", "не зафікс."
PACKAGES = ("torch", "ultralytics", "onnx", "onnxruntime", "onnxslim", "numpy", "opencv-python")


def sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def inputs_of(name: str) -> dict[str, str]:
    """Файли-входи етапу → sha256 (теку з сирими даними не хешуємо)."""
    return {o: sha(WORK / o) for n in STAGES[name][3] for o in STAGES[n][2] if (WORK / o).is_file()}


def read_lock() -> dict[str, dict[str, str]]:
    return json.loads(LOCK.read_text(encoding="utf-8")) if LOCK.exists() else {}


def write_lock(lock: dict) -> None:
    LOCK.parent.mkdir(exist_ok=True)
    LOCK.write_text(json.dumps(lock, indent=2), encoding="utf-8")


def state(have_outputs: bool, now: dict[str, str], locked: dict[str, str] | None) -> str:
    if not have_outputs:
        return MISSING
    if locked is None:
        return UNLOCKED
    return OK if now == locked else STALE


def states() -> dict[str, str]:
    """Стан кожного етапу; «немає» й «застаріло» передаються далі за `needs`."""
    out, lock = {}, read_lock()
    for name, (_, _, outputs, needs) in STAGES.items():
        s = state(all((WORK / o).exists() for o in outputs), inputs_of(name), lock.get(name))
        out[name] = STALE if s != MISSING and any(out[n] in (MISSING, STALE) for n in needs) else s
    return out


def cmd_lock() -> None:
    """Для артефактів, зроблених у попередніх заняттях уручну: «це узгоджений стан»."""
    st = states()
    if lost := [n for n, s in st.items() if s == MISSING]:
        raise SystemExit(f"немає артефактів етапів {lost} — фіксувати зарано")
    write_lock({n: inputs_of(n) for n in STAGES})
    print("зафіксовано:", LOCK)


def cmd_status() -> None:
    for name, s in states().items():
        print(f"{name:<10}{s:<11}{', '.join(STAGES[name][2])}")


def cmd_run(start: str | None, dry: bool) -> None:
    names, st = list(STAGES), states()
    todo = names[names.index(start):] if start else [n for n in names if st[n] in (MISSING, STALE)]
    if not todo:
        print("запускати нічого" + (" (є незафіксовані етапи: `pipeline.py lock`)" if UNLOCKED in st.values() else ""))
    for name in todo:
        folder, commands, outputs, _ = STAGES[name]
        if not commands:
            if st[name] == MISSING:
                raise SystemExit(f"{name}: етап ручний — розпакуйте експорт Roboflow у {outputs[0]}")
            continue
        for c in commands:
            print(f"[{name}] {folder}> python {c}", flush=True)
            if not dry:
                subprocess.run([sys.executable, *c.split()], cwd=WORK / folder, check=True)
        if not dry and (lost := [o for o in outputs if not (WORK / o).exists()]):
            raise SystemExit(f"{name}: команди завершились, але немає {lost}")
        if not dry:
            write_lock(read_lock() | {name: inputs_of(name)})


def lookup(row: dict) -> float | None:
    """Число з CSV за правилом `where` (col=value, через ;) і назвою стовпця."""
    path = WORK / row["file"]
    if not path.exists():
        return None
    cond = [c.split("=", 1) for c in row["where"].split(";") if c]
    with path.open(encoding="utf-8", newline="") as f:
        hits = [r for r in csv.DictReader(f) if all(r[k] == v for k, v in cond)]
    if len(hits) != 1:
        raise SystemExit(f"{row['file']}: під умову «{row['where']}» підпадає {len(hits)} рядків, а треба 1")
    return float(hits[0][row["column"]])


def cmd_verify() -> None:
    bad = 0
    with (HERE / "expected.csv").open(encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            got, want, tol = lookup(row), float(row["expected"]), float(row["tol"])
            ok = got is not None and abs(got - want) <= tol + 1e-9
            bad += not ok
            print(f"{'ok ' if ok else 'НІ '} {row['name']:<44}{want:>9} ± {tol:<6} отримано {got}")
    if bad:
        raise SystemExit(f"не збіглося: {bad}")
    print("усі числа відтворено")


def cmd_manifest() -> None:
    def ver(p: str) -> str | None:
        try:
            return version(p)
        except PackageNotFoundError:
            return None

    def git(*a: str) -> str:
        return subprocess.run(["git", *a], cwd=HERE, capture_output=True, text=True, check=True).stdout.strip()

    files = [o for _, _, outs, _ in STAGES.values() for o in outs if (WORK / o).is_file()]
    man = {"git": git("rev-parse", "HEAD"), "dirty": bool(git("status", "--porcelain")),
           "python": platform.python_version(), "os": platform.platform(), "cpu": platform.processor(),
           "packages": {p: ver(p) for p in PACKAGES},
           "sha256": {o: sha(WORK / o) for o in files}}
    out = HERE / "out" / "manifest.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(man, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(man, ensure_ascii=False, indent=2))


def selftest() -> None:
    assert state(False, {}, None) == MISSING
    assert state(True, {"a": "1"}, None) == UNLOCKED
    assert state(True, {"a": "1"}, {"a": "1"}) == OK
    assert state(True, {"a": "2"}, {"a": "1"}) == STALE
    seen: set[str] = set()
    for name, (_, _, _, needs) in STAGES.items():      # порядок у словнику має бути топологічним
        assert set(needs) <= seen, name
        seen.add(name)
    print("selftest ok")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("command", choices=("status", "run", "verify", "lock", "manifest", "selftest"))
    ap.add_argument("--from", dest="start", choices=STAGES, help="для run: від цього етапу й далі")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()
    {"status": cmd_status, "verify": cmd_verify, "lock": cmd_lock, "manifest": cmd_manifest, "selftest": selftest,
     "run": lambda: cmd_run(args.start, args.dry_run)}[args.command]()


if __name__ == "__main__":
    main()
