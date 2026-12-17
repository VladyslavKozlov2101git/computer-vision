# Computer Vision: від пікселів до детектора

Матеріали курсу **Computer Vision** (Beetroot Academy): огляд стеку технологій та детальний розбір кожного інструмента — від класичної обробки зображень до тренування й деплою детекторів.

## Структура репозиторію

```
computer-vision/
├── README.md              # цей файл
├── technologies.md        # перелік технологій і програма курсу
├── applied-lessons.md     # прикладні (практичні) заняття курсу
├── dissertation-course-analysis.md  # порівняння курсу з дисертацією
├── course-app/            # застосунок із 12 заняттями (Vue 3 + Vite)
├── work/                  # практика: 01-images … 12-capstone (скрипти, ноутбуки, README)
├── personal-course/       # 9 занять під дисертацію (тека: theory.md + practice.md)
└── technologies/          # детальний розбір кожної технології
    ├── README.md          # індекс усіх розборів
    ├── 01-python.md
    ├── 02-google-colab.md
    ├── ...
    └── 21-edge-ai.md
```

## Що всередині

- **[technologies.md](technologies.md)** — повний перелік технологій курсу та програма 12 занять.
- **[technologies/](technologies/README.md)** — окремий файл на кожну технологію з однаковою структурою: *Що це → Ключові поняття → Роль у курсі → Сильні сторони → Обмеження → Практичні нотатки*.

## Огляд технологій

| Група | Технології |
| --- | --- |
| Мова та середовище | Python, Google Colab, LMS |
| Класичний CV | OpenCV, NumPy, Matplotlib |
| Deep Learning | PyTorch, ResNet18, YOLOv8, YOLO26/-seg, YOLO-World, DETR/RT-DETR, SAM, SAHI |
| Дані та продакшен | Roboflow, CVAT, формати YOLO/COCO/VOC, ByteTrack/BoT-SORT, ONNX/onnxruntime, квантизація, Edge AI |

## З чого почати

1. Відкрий [technologies/README.md](technologies/README.md) — це індекс усіх розборів.
2. Обери категорію й переходь до потрібного файлу.
