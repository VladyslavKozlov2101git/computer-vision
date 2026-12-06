# Практика 4. Дрібні об'єкти: SAHI vs ручний тайлінг

> Теорія: [theory.md](theory.md)

## Мета
Чесно порівняти три підходи на одному полігоні: ваш тайлінг, SAHI, просто більший `imgsz`.

## Передумови
- `pip install sahi ultralytics`.
- `VHR_28.07.2025_полігон.tif` і полігон `дослідний-полігон.geojson`.
- Навчена модель.

## Покроково

1. Прогін SAHI:
```python
from sahi import AutoDetectionModel
from sahi.predict import get_sliced_prediction
det = AutoDetectionModel.from_pretrained(
    model_type="ultralytics",
    model_path="runs/craters/local-ft/weights/best.pt",
    confidence_threshold=0.45, device="cuda:0")
res = get_sliced_prediction("VHR_28.07.2025_полігон.tif", det,
    slice_height=640, slice_width=640,
    overlap_height_ratio=0.15, overlap_width_ratio=0.15)
print(len(res.object_prediction_list))
```
2. Прогін вашим `detect_craters_tiled.py` (як є).
3. Прогін без тайлінгу: `m.predict(..., imgsz=1280)`.
4. Візьміть 3–5 вікон по 170×170 м, вручну порахуйте вирви; порахуйте **повноту** кожного методу.
5. Хибні: сума детекцій на `craters-NO_surface`.
6. Таблиця:

| Метод | recall | FP | час на полігон |
| --- | --- | --- | --- |
| ручний тайлінг | | | |
| SAHI | | | |
| imgsz=1280 | | | |

## Чекліст
- [ ] SAHI запущено на полігоні.
- [ ] Пораховано повноту на ручних вікнах.
- [ ] Пораховано хибні на негативах.
- [ ] Заміряно час кожного методу.
- [ ] Заповнено таблицю й зроблено висновок.

## Що здати
`work/04-sahi/`: конфіг SAHI, скрипт/команди, таблиця порівняння, висновок «що брати в продакшн».

## Критерії успіху
- Розумієте ціну тайлінгу (латентність vs повнота).
- Можете обґрунтувати вибір методу числами, а не відчуттям.
