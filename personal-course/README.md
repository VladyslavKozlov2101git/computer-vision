# Персональна програма курсу Computer Vision під дисертацію

Курс зібрано під ваш реальний проєкт — **детекція вирв/зон бомбтурбації** (`kupiansk_craters`, YOLOv11 → YOLO26-n, PyQGIS, обсяг за НАН). Мета — закрити саме ті прогалини, які видно з дисертації, а не проходити загальний курс удруге.

## Для кого і з якого рівня

Ви вже вмієте:
- готувати дані й розмічати в Roboflow, робити тайлінг, розтяг контрасту;
- донавчати YOLO (hosted), рахувати повноту вручну, інтегрувати з QGIS;
- працювати з ДЗЗ, спектральними індексами, Sentinel/Planet.

Прогалини, які закриває програма:
1. **Локальне тренування** (PyTorch вручну), а не лише hosted-Roboflow.
2. **Доказова валідація без витоку** (mAP, PR, F1) замість «візуальної перевірки».
3. **Дрібні об'єкти** (SAHI, тайлінг) і **бенчмарк архітектур**.
4. **Сегментація** (YOLO26-seg, SAM) замість `bbox × 0,51`.
5. **Доменний зсув і активне навчання** (ваші хибнопозитиви на текстури).
6. **Edge-деплой** (ONNX, квантизація) для заявленого БпЛА.

## Структура

9 занять. **Кожне заняття — окрема тека** з двома файлами:

```
personal-course/
├── README.md
├── 01-pytorch-training-loop/
│   ├── theory.md       # мета, теорія, пояснення, квіз, джерела
│   └── practice.md     # покрокова практика, чекліст, що здати
├── 02-validation-metrics/
│   ├── theory.md
│   └── practice.md
├── ...
└── 09-pipeline-capstone/
    ├── theory.md
    └── practice.md
```

- **`theory.md`** — мета й зв'язок із дисертацією, теорія (з джерелами), просте пояснення «на пальцях», квіз (5 питань, відповіді згорнуті), джерела, артефакт.
- **`practice.md`** — мета практики, передумови, покроковий план із кодом, чекліст, що здати, критерії успіху.

Час на заняття: ~40–60 хв теорії + 60–120 хв практики. Практику можна робити в Colab або локально.

## Розклад

| № | Тема | Зв'язок із дисертацією | Артефакт |
| --- | --- | --- | --- |
| [1](01-pytorch-training-loop/) | Тренувальний цикл PyTorch | Перехід з hosted-Roboflow на локальне тренування | Робочий цикл навчання CNN на плитках |
| [2](02-validation-metrics/) | Валідація без витоку, mAP, F1 | mAP не ставили через витік — тут виправляємо | Звіт метрик за grouped-split |
| [3](03-transfer-learning-finetune/) | Transfer learning і fine-tuning | `/9 → /15`, доменний розрив | Локальний fine-tune + криві train/val |
| [4](04-small-objects-sahi/) | Дрібні об'єкти, SAHI, тайлінг | повнота 65–82 %, мін. вирва 3,74 м | SAHI vs ручний тайлінг: recall/ціна |
| [5](05-detector-benchmark/) | Архітектури й бенчмарк | «YOLOv11 vs YOLO26» у тезах | Таблиця `mAP × latency × size` |
| [6](06-segmentation-sam/) | Сегментація, YOLO26-seg, SAM | точніша площа/обсяг замість `×0,51` | Маска зони → площа й обсяг |
| [7](07-drift-active-learning/) | Доменний зсув, active learning | мозаїка↔ортофото, сезони, хибні на текстури | Data flywheel + версіонування |
| [8](08-edge-onnx-quantization/) | ONNX, квантизація, edge | заявлений бортовий БпЛА | ONNX + FP16/INT8 + бенчмарк |
| [9](09-pipeline-capstone/) | Наскрізний пайплайн і capstone | збірка всього в дисертацію | Відтворюваний пайплайн + план |

У кожній теці: `theory.md` + `practice.md`.

## Як користуватися

- Проходьте **по порядку**: кожне заняття спирається на попереднє.
- Перед заняттям відкривайте відповідний розбір у [`../technologies/`](../technologies/README.md).
- Спершу читайте `theory.md`, потім виконуйте `practice.md`.
- Квіз проходьте **до** відповідей: спершу своя відповідь, потім розгорніть `<details>`.
- Артефакт заняття зберігайте в окрему теку (напр. `personal-course/work/NN-...`), щоб у кінці скласти capstone.

## Загальна бібліографія

**Оглядові статті та класика**
- Redmon J. et al. *You Only Look Once: Unified, Real-Time Object Detection*. 2016. arXiv:1506.02640.
- Lin T.-Y. et al. *Microsoft COCO: Common Objects in Context*. 2014. arXiv:1405.0312.
- Carion N. et al. *End-to-End Object Detection with Transformers (DETR)*. 2020. arXiv:2005.12872.
- Zhao Y. et al. *DETRs Beat YOLOs on Real-time Object Detection (RT-DETR)*. 2023. arXiv:2304.08069.
- Kirillov A. et al. *Segment Anything*. 2023. arXiv:2304.02643.
- Akyon F. C. et al. *Slicing Aided Hyper Inference and Fine-tuning for Small Object Detection (SAHI)*. 2022. arXiv:2202.06934.
- Jacob B. et al. *Quantization and Training of Neural Networks for Efficient Integer-Arithmetic-Only Inference*. 2018. arXiv:1712.05877.
- Rabanser S. et al. *Failing Loudly: An Empirical Study of Methods for Detecting Dataset Shift*. 2019. arXiv:1810.11953.
- Sculley D. et al. *Hidden Technical Debt in Machine Learning Systems*. NeurIPS, 2015.
- Settles B. *Active Learning Literature Survey*. University of Wisconsin–Madison, 2009.

**Документація**
- PyTorch Tutorials — <https://pytorch.org/tutorials/>
- Ultralytics Docs (моделі, train/val/export, сегментація) — <https://docs.ultralytics.com/>
- ONNX — <https://onnx.ai/> · ONNX Runtime — <https://onnxruntime.ai/docs/>
- NVIDIA TensorRT — <https://docs.nvidia.com/deeplearning/tensorrt/>
- SAHI — <https://github.com/obss/sahi>
- Segment Anything (Meta) — <https://github.com/facebookresearch/segment-anything>
- DETR — <https://github.com/facebookresearch/detr> · RT-DETR — <https://github.com/lyuwenyu/RT-DETR>
- COCO detection eval — <https://cocodataset.org/#detection-eval>

---

> Правило курсу: **кожне число — з джерела або з власного прогону**. Це збігається з правилом вашої дисертації (див. `../dissertation-course-analysis.md`).
