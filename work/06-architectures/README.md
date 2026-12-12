# Заняття 06 — робоча тека

Практика до заняття «Архітектури детекторів і дрібні об’єкти: YOLO, DETR, SAHI».

```
06-architectures/
├── lesson-06-starter.ipynb   # стартовий ноутбук
├── benchmark.py              # latency/params/розмір + mAP crater_exp на valid
├── sahi_compare.py           # full-image vs SAHI vs ручний тайлінг
├── data/
│   ├── craters.yaml          # реальний Roboflow-датасет із заняття 04
│   ├── VHR_28.07.2025_полігон.tif
│   └── vhr_crop.png          # вікно 2500×2500 для швидких замірів
├── *.pt                      # ваги моделей (не комітяться)
└── out/                      # таблиці, графіки, overlay
```

Ноутбук запускайте **з цієї теки**. Дані вже підготовлені: реальний
YOLO-датасет (701 зображення, 1 клас `Kupiansk_Craters`) і VHR-полігон
6897×10683. Для швидкості SAHI-порівняння йде на центральному вікні
2500×2500; на повному полігоні запускайте той самий скрипт без crop.

## Моделі

- `yolo11n.pt`, `yolo26n/s/m.pt` — COCO-детектори Ultralytics;
- `rtdetr-l.pt` — RT-DETR (NMS-free);
- `crater_exp.pt` — донавчений детектор вирв із `CraterModel` (клас
  `Kupiansk_Craters`). Тільки для нього mAP на crater-даних має сенс;
  COCO-моделі без fine-tuning дадуть 0 або випадкові класи.

## Запуск

```powershell
python benchmark.py --image data/vhr_crop.png --imgsz 640
python benchmark.py --val                 # mAP crater_exp на valid, кілька хвилин
python sahi_compare.py --image data/vhr_crop.png
jupyter notebook lesson-06-starter.ipynb
```

`benchmark.py` пише `out/benchmark.csv` і `out/val_metrics.csv`;
`sahi_compare.py` — `out/sahi_compare.csv` та overlay. Ноутбук читає ці файли,
будує таблиці й графік Парето.

## Що важливо побачити

SAHI/тайлінг знаходить більше дрібних вирв, але коштує в рази більше часу.
Порівнюйте не лише кількість детекцій, а `mAP`/recall на валідації та latency.

## Референсний прогін (CPU)

- `crater_exp.pt` (YOLO26m, imgsz=1024, valid): **mAP50 0.314,
  mAP50-95 0.076**, precision 0.470, recall 0.383;
- VHR-вікно 2500×2500: full-image — 6 детекцій / 5.5 с, SAHI 640/0.2 —
  21 / 30.7 с, ручний тайлінг 1024/0.2 — 29 / 25.7 с;
- COCO-моделі на вирвах дають 0 детекцій — їхні `params`/latency показують
  ціну архітектури, але не якість на crater-домені.

Абсолютні latency залежать від навантаження CPU; для дисертації міряйте
на одному й тому самому залізі з warmup і медіаною.
