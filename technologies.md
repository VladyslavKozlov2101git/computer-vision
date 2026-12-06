# Технології та інструменти курсу «Computer Vision: від пікселів до детектора» (Beetroot Academy)

Джерело: [Сторінка курсу на Beetroot Academy](https://beetroot.academy/courses/online/course-computer-vision)  
Формат: 12 практичних занять (28 годин, з них 24 — з тренером) + вступна та ретро-зустріч, 12+ Colab-ноутбуків, власноруч дотренований детектор і capstone-проєкт.

---

## 1. Основний стек технологій

### Мова програмування та середовище
- **Python** — основна мова для практики та навчання моделей (у контексті CV-досліджень і тренування).
- **Google Colab** — основне середовище виконання коду з безкоштовним GPU.
- **LMS (Beetroot Academy)** — платформа з теорією, записами занять і матеріалами.

### Класичний Computer Vision та робота з даними
- **OpenCV** — фільтрація, виявлення країв (Собель, Canny), морфологічні операції, робота з контурами, порогова обробка (`binary`, `adaptive`, `Otsu`).
- **NumPy** — робота із зображеннями як числовими масивами (`H×W×C`, `dtype`, ручна згортка, булеві маски).
- **Matplotlib** — візуалізація зображень, гістограм, кривих навчання (`train/val`), матриць помилок (`confusion matrix`) та результатів фільтрації.

### Deep Learning, моделі та архітектури
- **PyTorch** — побудова нейронних мереж (від одного нейрона та простої CNN до тренувального циклу, `freeze/unfreeze`, формат ваг `.pt`).
- **ResNet (`ResNet18`)** — transfer learning та класифікація зображень (у т.ч. на `aerial`-фото).
- **YOLOv8** — архітектура детекції об'єктів (порівняння еволюції YOLO).
- **YOLO26 / `YOLO26-seg`** — сучасний детектор і модель інстанційної сегментації (порівняння розмірів `nano / small / medium`, тренування, `model.info()`, `model.track()`).
- **YOLO-World** — детекція об'єктів за текстовим запитом (open-vocabulary).
- **DETR / RT-DETR** — трансформерні архітектури детекції об'єктів (NMS-free підхід, порівняння `mAP × latency` з YOLO).
- **SAM (Segment Anything Model)** — foundation model для сегментації з prompt-режимами та гібридний пайплайн `YOLO → SAM`.
- **SAHI (Slicing Aided Hyper Inference)** — техніка `tiling` для детекції малих об'єктів.

### Розмітка даних, трекінг і продакшен (Data & Deployment)
- **Roboflow** — збір, аналіз та розмітка датасетів, експорт даних.
- **CVAT** — огляд та порівняння інструментів розмітки (`Roboflow` vs `CVAT`).
- **Формати датасетів:** `YOLO`, `COCO`, `Pascal VOC`.
- **Трекінг на відео:** **ByteTrack** та **BoT-SORT** (підрахунок перетинів лінії, трекінг об'єктів).
- **ONNX / `onnxruntime`** — експорт моделей (`.pt → ONNX`) та інференс для оптимізації під цільове залізо.
- **Оптимізація та квантизація:** **FP32 → FP16 → INT8**, оцінка компромісу `формат × розмір × latency × mAP`, `latency` vs `throughput`.
- **Edge-залізо (огляд та цільові платформи):** **NVIDIA Jetson**, **Raspberry Pi**, **NPU**.

---

## 2. Технології та концепції за програмою курсу

| Етап | Тема | Технології, методи та інструменти |
| --- | --- | --- |
| **Вступна зустріч** | Знайомство з викладачем та форматом | Google Colab, LMS, треки `general` / `dual-use` |
| **Заняття 1** | Що бачить комп'ютер: зображення та фільтрація | Зображення як масив (`H×W×C`, `dtype`, буфер у пам'яті), колірні простори, гістограми, `resize`, ручна згортка без OpenCV, фільтри (`blur`, `Gaussian blur`, `sharpen`), thresholding (`binary`, `adaptive`, `Otsu`) |
| **Заняття 2** | Краї, морфологія, контури + міні-проєкт | OpenCV, градієнти (Собель), Canny, морфологічні операції, контури, `bounding boxes`, пайплайн підрахунку об'єктів |
| **Заняття 3** | Нейромережі: як мережа вчиться бачити | PyTorch, нейрон, loss, градієнтний спуск, CNN (`convolution → activation → pooling → head`), тренувальний цикл, візуалізація навчених фільтрів |
| **Заняття 4** | Transfer learning на практиці | Pretrained-моделі, `ResNet18`, Google Colab GPU, `freeze/unfreeze`, аугментація, криві `train/val`, `confusion matrix`, `overfitting`, `domain gap` на aerial-фото |
| **Заняття 5** | Детекція об'єктів з YOLO | Сітка, `confidence`, `IoU`, `YOLO26`, `YOLO-World` (текстові запити), моделі `nano / small / medium`, детекція на відео |
| **Заняття 6** | Архітектури детекторів: YOLO зсередини та альтернативи | `backbone → neck → head`, `anchor-free`, `NMS-free`, `YOLOv8` vs `YOLO26`, `DETR / RT-DETR`, малі об'єкти (`tiling`, `SAHI`), `model.info()`, таблиця `mAP × latency` |
| **Заняття 7** | Дані для CV: збір і розмітка | Data-centric AI, дисбаланс і шум у датасетах, `Roboflow` vs `CVAT`, формати `YOLO / COCO / Pascal VOC`, вибір треку (`general` / `dual-use`) |
| **Заняття 8** | Fine-tuning YOLO на власних даних | Fine-tuning `YOLO26`, гіперпараметри, метрики (`mAP`, `precision`, `recall`, `F1`), аналіз помилок, ітеративний підхід |
| **Заняття 9** | Сегментація та трекінг | Семантична vs інстанційна сегментація, `YOLO26-seg`, маска як булевий масив, `SAM` (prompt-режими), гібрид `YOLO → SAM`, трекінг `ByteTrack` vs `BoT-SORT`, `model.track()`, підрахунок перетинів лінії |
| **Заняття 10** | CV in Production I: моніторинг та ітерації | `Data drift`, `domain shift`, `data flywheel`, `active learning`, версіонування датасету й моделі, відбір кадрів із `low confidence` |
| **Заняття 11** | CV in Production II: Edge AI | `Latency` vs `throughput`, експорт `.pt → ONNX`, `onnxruntime`, квантизація `FP32 → FP16 → INT8`, Jetson, Raspberry Pi, NPU, бенчмарк (`формат × розмір × latency × mAP`) |
| **Заняття 12** | Фінал: кейси, наскрізний пайплайн, дорожня карта | Повний пайплайн (`збір → розмітка → тренування → валідація → деплой → моніторинг`), розбір кейсів (Looksery/Snapchat, Reface, Ajax Systems, miltech, Petcube), roadmap, capstone |
| **Ретро-зустріч** | Підсумки та презентація | Презентація capstone-проєктів учасників, зворотний зв'язок |
