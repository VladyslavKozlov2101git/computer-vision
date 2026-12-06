# Практика 8. ONNX, квантизація, бенчмарк

> Теорія: [theory.md](theory.md)

## Мета
Довести edge-придатність числами: ONNX + FP16/INT8 + таблиця `формат × розмір × latency × mAP`.

## Передумови
- `ultralytics`, `onnx`, `onnxruntime`.
- Бажано цільове залізо (Jetson/CPU) або хоча б CPU.

## Покроково

1. Експорт:
```python
from ultralytics import YOLO
m = YOLO("runs/craters/local-ft/weights/best.pt")
m.export(format="onnx", opset=17, dynamic=True)
```
2. **Перевірка збігу виходів** ONNX vs PyTorch на 5 входах (макс. різниця < 1e-3).
3. INT8 (динамічна):
```python
from onnxruntime.quantization import quantize_dynamic, QuantType
quantize_dynamic("best.onnx", "best_int8.onnx", weight_type=QuantType.QInt8)
```
4. FP16/engine на GPU: `m.export(format="engine", half=True)` (TensorRT).
5. Бенчмарк із warmup (як у занятті 5) — latency/throughput.
6. Порахуйте `mAP` кожного варіанта на тій самій валідації.
7. Таблиця:

| Формат | Розмір | latency CPU | latency GPU | FPS | mAP@0.5 | втрата mAP |
| --- | --- | --- | --- | --- | --- | --- |
| FP32 | | | | | | — |
| FP16 | | | | | | |
| INT8 | | | | | | |

## Чекліст
- [ ] ONNX експортовано.
- [ ] Збіг виходів перевірено.
- [ ] Отримано FP16/INT8.
- [ ] Заміряно latency/throughput.
- [ ] Пораховано mAP кожного варіанта.
- [ ] Заповнено таблицю й обрано варіант для борту.

## Що здати
`work/08-edge/`: `.onnx`, `.onnx`/`.engine` FP16/INT8, скрипт бенчмарку, таблиця, висновок.

## Критерії успіху
- Розумієте компроміс «розмір/швидкість/точність».
- Можете пояснити, навіщо калібровка для INT8 і чому latency міряють на edge.
