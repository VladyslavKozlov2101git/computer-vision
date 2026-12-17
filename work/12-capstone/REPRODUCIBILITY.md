# Як повторити результат

Мета: отримати ті самі числа, що в `expected.csv`, маючи репозиторій і експорт
датасету. Порядок команд важливий; усі шляхи — від `work/`.

## 1. Середовище

| що | версія |
|---|---|
| Python | 3.14.4, Windows 11 |
| torch | 2.11.0 + CUDA 12.8 |
| ultralytics | 8.4.40 |
| onnx / onnxruntime / onnxslim | 1.21.0 / 1.24.4 / 0.1.91 |
| numpy / opencv-python | 2.4.4 / 4.13.0.92 |
| залізо | i7-13620H, RTX 4060 Laptop 8 ГБ, 16 ГБ RAM |

```powershell
pip install torch==2.11.0 torchvision==0.26.0 --index-url https://download.pytorch.org/whl/cu128
pip install ultralytics==8.4.40 onnx==1.21.0 onnxruntime==1.24.4 onnxslim==0.1.91 pillow matplotlib jupyter lap
```

Точний стан конкретної машини: `python pipeline.py manifest` → `out/manifest.json`
(git-коміт, версії, sha256 ваг і таблиць).

## 2. Дані

- **Джерело:** проєкт Roboflow `Kupiansk_Craters 2`, версія **v16**, експорт
  YOLO. 751 зображення, 5 041 рамка, один клас.
- **Куди:** розпакувати в `04-transfer/data/roboflow_raw/{train,valid,test}`.
- **Не комітиться:** знімки й координати — чутливі дані.

## 3. Правила розмітки

- Рамка = **зона бомбтурбації**: уся світла пляма, а не лише темне ядро вирви.
- Негативи перевіряти очима: у занятті 07 7 із 16 «поверхневих негативів»
  містили вирви.
- Split — за групами перекриття, `seed 42`: 563 / 113 / 75 кадрів, 0 спільних
  ділянок. Split самого Roboflow не використовувати: 20 кадрів valid/test
  перекриваються з train.

## 4. Команди

```powershell
cd work/12-capstone
python pipeline.py run --dry-run     # подивитися
python pipeline.py run               # labels → train → validate → deploy → monitor
python pipeline.py verify
```

`run` замінює такі ручні кроки:

| етап | тека | команда | час |
|---|---|---|---|
| labels | `07-data` | `audit.py`, `grouped_split.py` | ~2 хв |
| train | `08-finetune` | `train.py --mode C --data grouped --seed 0` | ~7 хв, GPU |
| validate | `08-finetune` | `evaluate.py --split val`, `--split test --conf 0.25` | ~2 хв |
| deploy | `11-edge`, `12-capstone` | `export.py`, `benchmark.py`, `compare.py` | ~15–20 хв, CPU |
| monitor | `10-drift` | `monitor.py` | ~1–2 хв |

Рядки 09 і 10 (`active_eval`) у `verify` потребують ще
`09-segmentation/segment_area.py`, `09-segmentation/track.py` і
`10-drift/active_queue.py` — команди в README тих тек.

## 5. Що має збігтися

`expected.csv`: 13 чисел із допуском. Допуск ±0.02–0.03 — не недбалість:
навіть із `seed=0` і `deterministic=True` інша GPU чи версія cuDNN дасть трохи
інші ваги, а між seed test mAP50 гуляє від 0.597 до 0.665 (заняття 08).
**Latency навмисно не перевіряється** — вона залежить від заліза.

## 6. Версії

| версія | дані | split | поріг | метрика | джерело |
|---|---|---|---|---|---|
| `/9` | 606 | — | 0.20 | повнота ~25 % | стаття |
| `/15` | +46 плиток | — | 0.45 | повнота 82 % (18/22) | стаття |
| `local_C_s0` | 751 | grouped | 0.25 | test mAP50 0.665 · F1 0.619 | `08-finetune/out/` |
| ONNX FP32 | — | grouped | 0.25 | test mAP50 0.663 · F1 0.628 | `11-edge/out/quality.csv` |
| ONNX INT8 | — | grouped | 0.30 | test mAP50 0.616 · F1 0.587 | `11-edge/out/quality.csv` |
| **реліз** INT8 + плитка 2500 | — | grouped | 0.30 | test F1 **0.682** | `12-capstone/out/methods.csv` |

Перші два рядки міряні на інших даних і за іншим протоколом: вони — історія, а
не базова лінія для порівняння.

## 7. План розвитку

1. **Закрити домен 2025 / GSD 0.4 м.** Розмітити 50–100 вирв із нової сцени,
   додати до train масштабну аугментацію. Критерій: прапорці `scene.py` зникли,
   F1 на відкладеній частині сцени ≥ 0.6.
2. **Маски замість `bbox × 0.51`.** Розмітити 20–30 плиток полігонами, донавчити
   YOLO26-seg, порівняти площу з SAM. Критерій: похибка площі ≤ 15 %.
3. **Справжній борт.** Повторити `benchmark.py` на Jetson Orin Nano або Pi + NPU.
   Критерій: кадр 4225×2509 швидше за 1 с, F1 у межах інтервалу з таблиці.
