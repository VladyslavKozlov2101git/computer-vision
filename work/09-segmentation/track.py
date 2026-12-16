"""Трекінг вирв на відео: ByteTrack vs BoT-SORT + підрахунок перетинів лінії.

Пише:
    out/track_<name>.csv        кадр, id, conf, рамка, центр
    out/crossings_<name>.csv    id, кадр, x, y — перетини лінії вгору
    out/tracking_<name>.mp4     відео з рамками, id і лінією (якщо --save-video)
    out/tracking_summary.csv    зведена таблиця по всіх прогонах

Приклад:
    python track.py --source ../05-yolo/data/clip.mp4 --tracker bytetrack.yaml --name clip_byte
    python track.py --source data/panning_tile.mp4 --tracker botsort.yaml --line-y 320 --name pan_bot
"""
from __future__ import annotations

import argparse
import csv
import statistics
from pathlib import Path

import cv2
import numpy as np
from ultralytics import YOLO

HERE = Path(__file__).resolve().parent
WEIGHTS = HERE.parent / "08-finetune" / "runs" / "grouped_C_s0" / "weights" / "best.pt"
CLIP = HERE.parent / "05-yolo" / "data" / "clip.mp4"


def write_csv(path: Path, rows: list[dict], fields: list[str] | None = None) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fields or list(rows[0]))
        w.writeheader()
        w.writerows(rows)


def crossing_event(prev_y: float | None, cy: float, line_y: float) -> bool:
    """Перетин лінії вгору (об'єкт рухається знизу вгору)."""
    return prev_y is not None and prev_y > line_y >= cy


def update_summary(path: Path, row: dict) -> None:
    rows = []
    fields = list(row)
    if path.exists():
        old = list(csv.DictReader(path.open(encoding="utf-8")))
        fields = list(old[0]) if old else fields
        rows = [r for r in old if r.get("name") != row["name"]]
    rows.append(row)
    write_csv(path, rows, fields)


def selftest() -> None:
    assert crossing_event(330, 310, 320) and not crossing_event(310, 330, 320)
    assert not crossing_event(None, 300, 320) and crossing_event(321, 320, 320)
    print("selftest ok")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--source", type=Path, default=CLIP)
    ap.add_argument("--weights", type=Path, default=WEIGHTS)
    ap.add_argument("--tracker", default="bytetrack.yaml", choices=("bytetrack.yaml", "botsort.yaml"))
    ap.add_argument("--conf", type=float, default=0.25)
    ap.add_argument("--iou", type=float, default=0.7)
    ap.add_argument("--imgsz", type=int, default=640)
    ap.add_argument("--line-y", type=float, default=None, help="горизонтальна лінія, px; без неї — лише трекінг")
    ap.add_argument("--name", default=None)
    ap.add_argument("--save-video", action="store_true")
    ap.add_argument("--device", default="0")
    ap.add_argument("--out", type=Path, default=HERE / "out")
    ap.add_argument("--selftest", action="store_true")
    args = ap.parse_args()
    if args.selftest:
        return selftest()
    if not args.source.exists():
        raise SystemExit(f"немає відео: {args.source}")
    if not args.weights.exists():
        raise SystemExit(f"немає ваг: {args.weights} — спершу заняття 08")
    name = args.name or f"{args.source.stem}_{args.tracker.split('.')[0]}"
    out = args.out
    out.mkdir(parents=True, exist_ok=True)

    model = YOLO(str(args.weights))
    tracks: list[dict] = []
    crossings: list[dict] = []
    prev_y: dict[int, float] = {}
    crossed: set[int] = set()
    track_frames: dict[int, list[int]] = {}
    writer = None
    frames = 0
    det_total = det_with_id = 0

    cap = cv2.VideoCapture(str(args.source))
    if not cap.isOpened():
        raise SystemExit(f"не відкривається відео: {args.source}")
    fps = cap.get(cv2.CAP_PROP_FPS) or 8.0
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    if args.line_y is not None and args.save_video:
        writer = cv2.VideoWriter(str(out / f"tracking_{name}.mp4"),
                                 cv2.VideoWriter_fourcc(*"mp4v"), fps, (w, h))

    stream = model.track(source=str(args.source), tracker=args.tracker, conf=args.conf, iou=args.iou,
                         imgsz=args.imgsz, persist=True, stream=True, verbose=False, device=args.device)
    for frame_idx, r in enumerate(stream):
        frames += 1
        img = r.orig_img.copy() if (writer is not None) else None
        boxes = r.boxes.xyxy.cpu().numpy() if r.boxes is not None and len(r.boxes) else np.zeros((0, 4))
        confs = r.boxes.conf.cpu().numpy() if r.boxes is not None and len(r.boxes) else np.zeros((0,))
        ids = (r.boxes.id.int().cpu().tolist()
               if r.boxes is not None and r.boxes.id is not None and len(r.boxes) else [None] * len(boxes))
        det_total += len(boxes)
        for box, c, tid in zip(boxes, confs, ids):
            x1, y1, x2, y2 = (float(v) for v in box)
            cx, cy = (x1 + x2) / 2, (y1 + y2) / 2
            if tid is not None:
                det_with_id += 1
                track_frames.setdefault(int(tid), []).append(frame_idx)
                if args.line_y is not None and int(tid) not in crossed:
                    if crossing_event(prev_y.get(int(tid)), cy, args.line_y):
                        crossed.add(int(tid))
                        crossings.append({"id": int(tid), "frame": frame_idx,
                                          "x": round(cx, 1), "y": round(cy, 1)})
                prev_y[int(tid)] = cy
            tracks.append({
                "frame": frame_idx, "id": int(tid) if tid is not None else "",
                "conf": round(float(c), 3),
                "x1": round(x1, 1), "y1": round(y1, 1), "x2": round(x2, 1), "y2": round(y2, 1),
                "cx": round(cx, 1), "cy": round(cy, 1),
            })
            if writer is not None:
                cv2.rectangle(img, (round(x1), round(y1)), (round(x2), round(y2)), (0, 200, 0), 2)
                label = f"id {tid} {c:.2f}" if tid is not None else f"{c:.2f}"
                cv2.putText(img, label, (round(x1), max(14, round(y1) - 4)),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 0), 1, cv2.LINE_AA)
        if writer is not None:
            if args.line_y is not None:
                ly = int(round(args.line_y))
                cv2.line(img, (0, ly), (w, ly), (0, 0, 255), 2)
                cv2.putText(img, f"line y={ly}  crossed={len(crossings)}", (10, 24),
                            cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2, cv2.LINE_AA)
            writer.write(img)
    cap.release()
    if writer is not None:
        writer.release()

    lengths = [len(v) for v in track_frames.values()]
    summary = {
        "name": name, "source": args.source.name, "tracker": args.tracker.split(".")[0],
        "line_y": "" if args.line_y is None else args.line_y,
        "frames": frames, "detections": det_total, "detections_with_id": det_with_id,
        "unique_ids": len(track_frames), "crossings": len(crossings),
        "median_track_len": round(float(statistics.median(lengths)), 1) if lengths else 0,
        "mean_track_len": round(float(np.mean(lengths)), 2) if lengths else 0,
        "max_track_len": max(lengths) if lengths else 0,
    }
    write_csv(out / f"track_{name}.csv", tracks)
    write_csv(out / f"crossings_{name}.csv", crossings,
              ["id", "frame", "x", "y"])
    update_summary(out / "tracking_summary.csv", summary)

    print(f"{name}: {frames} кадрів, {det_total} детекцій, {len(track_frames)} id, "
          f"перетинів {len(crossings)}, медіана треку {summary['median_track_len']} кадрів")


if __name__ == "__main__":
    main()
