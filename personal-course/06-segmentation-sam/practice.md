# Практика 6. Сегментація замість bbox

> Теорія: [theory.md](theory.md)

## Мета
Отримати маску зони бомбтурбації й порівняти площу/обсяг із `bbox × 0,51`.

## Передумови
- `ultralytics` (+ `sam_b.pt` для SAM).
- 20–30 плиток, розмічені **масками** (усю світлу пляму, не лише ядро).

## Покроково

1. Розмітьте маски в Roboflow/CVAT (polygon/instance).
2. Варіант A — `YOLO26-seg`:
```python
from ultralytics import YOLO
m = YOLO("yolo26n-seg.pt")
m.train(data="data-seg.yaml", epochs=100, imgsz=640)
r = m("tile.jpg")
masks = r[0].masks.data
```
3. Варіант B — `YOLO → SAM`:
```python
from ultralytics import YOLO, SAM
yolo = YOLO("runs/craters/local-ft/weights/best.pt")
sam = SAM("sam_b.pt")
boxes = yolo("tile.jpg")[0].boxes.xyxy
out = sam("tile.jpg", bboxes=boxes.tolist())
```
4. Площа з маски: `area_m2 = mask.sum() * gsd**2` (`gsd` — м/пкс).
5. Площа з рамки: `bbox_area * 0.51**2` (як у вашому пайплайні).
6. Порахуйте обсяг для обох методів і порівняйте з `1 046 м³`.

## Чекліст
- [ ] Маски розмічені (20–30 плиток).
- [ ] Модель сегментації/гібрид працює.
- [ ] Площа з маски порахована в м².
- [ ] Порівняння «bbox vs маска» для тих самих об'єктів.
- [ ] Перерахований обсяг і різниця у %.
- [ ] Висновок про похибку методу.

## Що здати
`work/06-segmentation/`: маски, таблиця «площа bbox vs маска», перерахунок обсягу, висновок.

## Критерії успіху
- Розумієте, чому маска точніша за прямокутник.
- Можете пояснити role `gsd` у перерахунку площі.
