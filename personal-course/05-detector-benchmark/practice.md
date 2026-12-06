# Практика 5. Бенчмарк архітектур

> Теорія: [theory.md](theory.md)

## Мета
Побудувати власну таблицю `mAP × latency` для 3–4 моделей і графік «фронт Парето».

## Передумови
- `ultralytics`, `matplotlib`.
- Той самий `data.yaml` (grouped split) і те саме залізо для всіх моделей.

## Покроково

1. Валідація моделей:
```python
from ultralytics import YOLO
for w in ["yolo11n.pt","yolo26n.pt"]:
    m = YOLO(w)
    r = m.val(data="data.yaml", imgsz=640, conf=0.001)
    print(w, r.box.map50, r.box.map, r.speed, r.model.info())
```
2. Додайте RT-DETR (checkpoint Ultralytics/офіційний) за тим самим `data.yaml`.
3. Hardware-бенчмарк з розігрівом:
```python
import time, numpy as np
def latency(model, img, n=50):
    for _ in range(5): model(img)          # warmup
    t=[]
    for _ in range(n):
        s=time.perf_counter(); model(img); t.append((time.perf_counter()-s)*1000)
    return float(np.median(t))
```
4. Заміряйте окремо на CPU і GPU.
5. Заповніть таблицю:

| Модель | mAP@0.5 | mAP@.5:.95 | latency CPU | latency GPU | FPS | params | size |
| --- | --- | --- | --- | --- | --- | --- | --- |

6. Побудуйте графік `mAP vs latency` (кожна точка — модель).

## Чекліст
- [ ] Усі моделі на одній валідації, `imgsz`, залізі.
- [ ] Є warmup і медіана latency.
- [ ] Пораховано FPS.
- [ ] Заповнено таблицю.
- [ ] Побудовано графік Парето.
- [ ] Є висновок для дисертації.

## Що здати
`work/05-benchmark/`: скрипт замірів, таблиця, графік, висновок «яка модель і чому».

## Критерії успіху
- Пояснюєте різницю latency vs throughput.
- Не порівнюєте цифри з різних статей/заліза.
