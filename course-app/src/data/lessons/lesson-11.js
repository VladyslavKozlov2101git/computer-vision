export default {
  number: '11',
  slug: 'edge-onnx-quantization',
  title: 'Production II: Edge AI — ONNX, квантизація, бенчмарк',
  subtitle: 'Від .pt до INT8 на борту: формат × розмір × latency × mAP',
  eyebrow: 'Заняття 11',
  time: '55 хв теорії · 100 хв практики',
  source: 'Beetroot Academy, заняття 11 · personal-course/08',
  tags: ['ONNX', 'INT8', 'edge'],
  result:
    'ONNX FP32/FP16 і чотири варіанти INT8, перевірені на збіг із PyTorch, + таблиця «формат × розмір × latency × mAP» і обґрунтований вибір для борту.',
  theory: [
    {
      type: 'h2',
      id: 'meta',
      text: 'Мета й зв’язок із дисертацією',
    },
    {
      type: 'p',
      text: 'У статті «інтеграція в бортові системи БпЛА» поки **декларація**. Заняття перетворює її на виміряний результат: експорт моделі заняття 08, запуск через {{onnx-runtime|ONNX Runtime}} без PyTorch, {{quantization|квантизацію}} і чесний {{benchmark|бенчмарк}}.',
    },
    {
      type: 'callout',
      tone: 'goal',
      title: 'Результат заняття',
      text: 'INT8-модель на **3.16 МБ** замість 9.80, удвічі швидша за FP32 на одному потоці CPU (30 мс замість 60) — і точне знання, **де** вона втрачає якість.',
    },
    {
      type: 'h2',
      id: 'onnx',
      text: 'ONNX: модель без PyTorch',
    },
    {
      type: 'p',
      text: '{{onnx|ONNX}} — відкритий формат графа моделі, «PDF для нейромереж»: вузли (`Conv`, `Mul`, `Concat`) + ваги. Виконує його {{onnx-runtime|ONNX Runtime}} через провайдери: CPU, {{cuda|CUDA}}, {{tensorrt|TensorRT}}. На борту тоді потрібні лише numpy, OpenCV і onnxruntime — саме так написано `detector.py`.',
    },
    {
      type: 'code',
      lang: 'python',
      code: `import os
os.environ["YOLO_AUTOINSTALL"] = "false"   # інакше Ultralytics сам ставить onnxruntime-gpu

from ultralytics import YOLO
YOLO("best.pt").export(format="onnx", imgsz=640, opset=17, simplify=True, device="cpu")

import onnxruntime as ort
sess = ort.InferenceSession("best.onnx", providers=["CPUExecutionProvider"])
out = sess.run(None, {"images": blob})[0]  # (1, 300, 6): x1, y1, x2, y2, conf, class`,
    },
    {
      type: 'ul',
      items: [
        'YOLO26 — {{nms-free|NMS-free}}: граф одразу повертає до 300 готових рамок, {{nms|NMS}} після нього не потрібен.',
        '`best.pt` важить 5.39 МБ, а `fp32.onnx` — 9.80: Ultralytics зберігає чекпойнт у {{fp16|FP16}}. Порівнюйте INT8 з FP32-ONNX, а не з `.pt`.',
        'Граф має фіксований вхід 1×3×640×640. Letterbox тепер — **ваша** відповідальність: сірі поля 114, RGB, ділення на 255.',
      ],
    },
    {
      type: 'h2',
      id: 'parity',
      text: 'Спершу — збіг виходів',
    },
    {
      type: 'p',
      text: 'До будь-яких замірів подайте **той самий тензор** у PyTorch і в ONNX та порівняйте рамки. FP32 мусить збігтися майже до останнього біта. Якщо ні — різниця у препроцесингу, і міряти mAP ще зарано.',
    },
    {
      type: 'table',
      head: ['Варіант', 'Знайдено рамок', 'макс. Δconf', 'макс. Δрамки, px'],
      rows: [
        ['`fp32`', '29 / 29', '0.0000024', '0.00006'],
        ['`fp16`', '29 / 29', '0.0027', '0.32'],
        ['`int8_static`', '29 / 29', '0.14', '11'],
        ['`int8_full`', '**0 / 29**', '—', '—'],
      ],
    },
    {
      type: 'p',
      text: 'INT8 не зобов’язаний збігатися до тисячних — його якість вирішує mAP. Але **0 із 29** — це вже не «втрата точності», а зламана модель. Чому — два розділи нижче.',
    },
    {
      type: 'h2',
      id: 'quantization',
      text: 'Квантизація: FP32 → FP16 → INT8',
    },
    {
      type: 'ul',
      items: [
        '**FP32** — еталон, 4 байти на число.',
        '**{{fp16|FP16}}** — 2 байти, майже без втрат. Прискорює GPU й {{jetson|Jetson}}; на CPU onnxruntime повертає згортки у FP32, тож виграш — лише розмір файлу.',
        '**{{int8|INT8}}** — 1 байт і цілочисельна арифметика; найбільший виграш на CPU та {{npu|NPU}}.',
        '**Динамічна** квантизація рахує діапазони активацій на льоту, **статична** — заздалегідь, на {{calibration|калібрувальних}} кадрах.',
        '**{{ptq|PTQ}}** — після навчання (це заняття); **{{qat|QAT}}** — під час навчання, дорожче, але точніше.',
      ],
    },
    {
      type: 'code',
      lang: 'python',
      code: `from onnxruntime.quantization import quantize_static, QuantFormat, QuantType

quantize_static(
    "prepared.onnx", "int8_static.onnx",
    Tiles(100),                          # 100 кадрів TRAIN з тим самим letterbox, що й на борту
    quant_format=QuantFormat.QDQ, per_channel=True,
    activation_type=QuantType.QUInt8, weight_type=QuantType.QInt8,
    nodes_to_exclude=decode_nodes,       # декодування голови лишаємо у FP32
)`,
    },
    {
      type: 'callout',
      tone: 'warn',
      title: 'Пастка: quantize_dynamic у 10 разів повільніший',
      text: 'Рецепт із більшості туторіалів — `quantize_dynamic(…, QInt8)` в один рядок, без калібрування. Файл стає 2.87 МБ, а кадр — **670 мс замість 60**. Профіль показує: 95 % часу з’їдає вузол `ConvInteger`. Динамічний режим годиться для `MatMul` у трансформерах; для згорток беріть статичний.',
    },
    {
      type: 'h2',
      id: 'head',
      text: 'Чому INT8 на весь граф вбиває детектор',
    },
    {
      type: 'p',
      text: 'Останній `Concat` складає в один тензор координати (сотні пікселів) і {{confidence|confidence}} (0…1). Статична INT8 дає тензору **один** `scale` на всіх, і задають його великі числа. У нашому `int8_full` він дорівнює 4.94: рамка зсунеться щонайбільше на 2–3 px, а confidence 0.53 перетвориться на `round(0.53 / 4.94) = 0`.',
    },
    {
      type: 'p',
      text: 'Це найпідступніша поломка заняття: файл малий (3.10 МБ), latency чудова (11 мс), помилок немає — а **mAP дорівнює нулю**. Ліки прості: виключити з квантизації 34 вузли декодування (`Concat`, `Sigmoid`, `TopK`…). Ціна — 0.06 МБ, швидкість не змінилась.',
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'Калібрування',
      text: 'Кадри — з **train**, бо val потрібен для порогу, а test — для звіту. Більше — не завжди краще: 300 кадрів дали на val mAP50 0.698 проти 0.726 у 100. MinMax бере крайні значення, тож один нетиповий кадр розтягує діапазон для всіх.',
    },
    {
      type: 'h2',
      id: 'metrics',
      text: 'Latency і throughput — різні відповіді',
    },
    {
      type: 'p',
      text: '{{latency|Latency}} — скільки чекає один кадр; {{throughput|throughput}} — скільки кадрів за секунду проходить загалом. Міряйте з {{warmup|прогрівом}}, беріть **медіану** й p95, на GPU викликайте `torch.cuda.synchronize()` — інакше заміряєте лише постановку в чергу.',
    },
    {
      type: 'table',
      head: ['RTX 4060 Laptop', 'batch 1, мс', 'кадрів/с', 'batch 16, мс', 'кадрів/с'],
      rows: [
        ['FP32', '7.6', '132', '32.9', '486'],
        ['FP16', '9.0', '111', '19.4', '**823**'],
      ],
    },
    {
      type: 'p',
      text: 'Batch 16 піднімає throughput у 3.7–7.4 раза, але кожен кадр чекає на весь batch. Для борту важлива перша колонка, для архіву знімків — остання. І FP16 виграє лише тоді, коли карта справді завантажена.',
    },
    {
      type: 'h2',
      id: 'benchmark',
      text: 'Таблиця: формат × розмір × latency × mAP',
    },
    {
      type: 'table',
      head: ['Варіант', 'МБ', '1 потік, мс', '6 потоків, мс', 'val mAP50', 'test mAP50', 'conf із val', 'test F1'],
      rows: [
        ['`fp32`', '9.80', '60.1', '16.5', '0.721', '**0.663**', '0.25', '**0.628**'],
        ['`fp16`', '4.97', '61.5', '16.4', '0.720', '0.660', '0.25', '0.624'],
        ['`int8_dynamic`', '2.87', '**669.9**', '**159.0**', '0.692', '0.642', '0.15', '0.610'],
        ['`int8_dynamic_u8`', '2.87', '53.0', '28.2', '0.697', '0.621', '0.20', '0.608'],
        ['`int8_full`', '3.10', '30.0', '11.3', '0.000', '**0.000**', '—', '**0.000**'],
        ['**`int8_static`**', '**3.16**', '**30.1**', '**10.9**', '0.726', '0.616', '0.30', '0.587'],
      ],
    },
    {
      type: 'p',
      text: 'i7-13620H, медіана 50 прогонів, лише інференс. Зверніть увагу на стовпець `conf`: квантизація зсуває confidence, тому **поріг обирають заново для кожного варіанта** — на val, як у занятті 08.',
    },
    {
      type: 'h2',
      id: 'hidden-loss',
      text: 'Де INT8 насправді втрачає',
    },
    {
      type: 'p',
      text: 'На val INT8 не втратив нічого (0.726 проти 0.721), на test — 0.047 mAP50. Різниця F1 −0.041 має 95 % інтервал **[−0.083; +0.009]**: 75 кадрів замало, щоб довести втрату. Відповідь дає розріз за серіями — той самий прийом, що в занятті 10.',
    },
    {
      type: 'table',
      head: ['Серія test', 'кадрів', 'fp32, F1', 'int8_static, F1'],
      rows: [
        ['`qgis_2026-04-28`', '41', '0.766', '0.798'],
        ['`loc`', '14', '0.752', '0.719'],
        ['`screenshot`', '8', '0.696', '0.667'],
        ['**`location`**', '10', '**0.481**', '**0.374**'],
      ],
    },
    {
      type: 'p',
      text: 'Провал знову в `location`: кадр 4225×2509 стиснуто до 640, вирва займає 8–16 px ({{small-objects|дрібні об’єкти}}). Квантизація добиває те, що й так було на межі. Тому лікування — не «краща квантизація», а {{tiling|тайлінг}}: у занятті 12 INT8 із плитками обійде FP32 на повному кадрі.',
    },
    {
      type: 'h2',
      id: 'hardware',
      text: 'Залізо',
    },
    {
      type: 'ul',
      items: [
        '**{{jetson|Jetson}}** (Orin Nano й старші) — GPU + {{cuda|CUDA}}/{{tensorrt|TensorRT}}; звідси FP16/INT8 engine: `export(format="engine", half=True)` запускають **на самому Jetson**.',
        '**Raspberry Pi** — слабкий CPU: INT8 і nano-моделі, часто разом із {{npu|NPU}} (Hailo).',
        '**{{npu|NPU}}** — найвища ефективність на {{int8|INT8}}, але свій SDK і обмежений набір вузлів; `TopK` і `GatherElements` часто лишаються на CPU.',
      ],
    },
    {
      type: 'callout',
      tone: 'warn',
      title: 'Чого ми не міряли',
      text: 'Jetson, Pi й NPU в нас немає, тому чисел для них у таблиці теж немає. «1 потік i7» — не емуляція Pi, а тенденція. Для висновку про борт запустіть `benchmark.py` **на борту**; енергоспоживання там само міряють ватметром або `tegrastats`.',
    },
    {
      type: 'h2',
      id: 'plain',
      text: 'На пальцях',
    },
    {
      type: 'callout',
      tone: 'idea',
      title: 'Одна лінійка на все',
      text: 'INT8 — це лінійка лише з **256 поділками**. Якщо нею міряти кімнату, поділка виходить 5 см — для шафи досить. Але спробуйте тією ж лінійкою виміряти товщину монети: вийде **нуль**. Саме це сталося з confidence, коли її поклали в один тензор із координатами. {{calibration|Калібрування}} — вибір довжини лінійки за справжніми предметами, а не за припущенням.',
    },
    {
      type: 'h2',
      id: 'quiz',
      text: 'Перевірка розуміння',
    },
    {
      type: 'quiz',
      items: [
        {
          q: 'Навіщо експортувати модель в ONNX?',
          a: 'Запуск без PyTorch і на різному залізі через {{onnx-runtime|ONNX Runtime}}: на борту досить numpy, OpenCV і onnxruntime.',
        },
        {
          q: 'ONNX-модель дає інші рамки, ніж PyTorch. Що перевірити першим?',
          a: 'Подати в обидві той самий тензор. Якщо виходи збіглися (у нас Δconf 2.4·10⁻⁶) — різниця в препроцесингу: letterbox, RGB/BGR, нормування.',
        },
        {
          q: 'Чому INT8 на весь граф дав mAP = 0?',
          a: 'Останній `Concat` об’єднує координати й confidence під одним `scale` = 4.94. Усе, що менше за 2.47, округлюється до нуля — отже, вся confidence.',
        },
        {
          q: 'Чому `quantize_dynamic` сповільнив модель у 10 разів?',
          a: 'Він замінює згортки на `ConvInteger`, який на CPU з вагами QInt8 дуже повільний — 95 % часу в профілі. Для CNN беруть статичну квантизацію.',
        },
        {
          q: 'Чи прискорює FP16 на CPU?',
          a: 'У нас — ні: 61.5 мс проти 60.1. Менший лише файл. {{fp16|FP16}} окупається на GPU, і то при завантаженій карті.',
        },
        {
          q: 'На val INT8 без втрат, на test −0.047 mAP50. Кому вірити?',
          a: 'Обом обережно: інтервал ΔF1 містить нуль. Корисніше питання — де саме втрата: у `location`, де вирви 8–16 px (F1 0.481 → 0.374).',
        },
        {
          q: 'Latency чи throughput — що важливіше для БпЛА?',
          a: '{{latency|Latency}}: кадр потрібен зараз. {{throughput|Throughput}} важливий для пакетної обробки архіву.',
        },
      ],
    },
    {
      type: 'h2',
      id: 'sources',
      text: 'Джерела',
    },
    {
      type: 'ul',
      items: [
        'ONNX — [onnx.ai](https://onnx.ai/) · ONNX Runtime, квантизація — [onnxruntime.ai/docs](https://onnxruntime.ai/docs/performance/model-optimizations/quantization.html).',
        'Jacob et al. «Quantization and Training of Neural Networks for Efficient Integer-Arithmetic-Only Inference», 2018 — [arXiv:1712.05877](https://arxiv.org/abs/1712.05877).',
        'NVIDIA TensorRT — [docs.nvidia.com/deeplearning/tensorrt](https://docs.nvidia.com/deeplearning/tensorrt/).',
        'Ultralytics Export — [docs.ultralytics.com](https://docs.ultralytics.com/modes/export/).',
        'Beetroot Academy, заняття 11 «CV in Production II: Edge AI».',
      ],
    },
    {
      type: 'h2',
      id: 'artifact',
      text: 'Артефакт заняття',
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'Що здати',
      text: '`work/11-edge/`: `out/models.csv`, `out/parity.csv`, `out/latency.csv`, `out/quality.csv`, `out/benchmark.csv`, два графіки й висновок для розділу «Production/БпЛА».',
    },
  ],
  practice: [
    {
      type: 'h2',
      id: 'goal',
      text: 'Мета практики',
    },
    {
      type: 'p',
      text: 'Довести edge-придатність числами: експортувати модель в {{onnx|ONNX}}, отримати робочий {{int8|INT8}}, виміряти `формат × розмір × latency × mAP` і обрати варіант для борту.',
    },
    {
      type: 'h2',
      id: 'prep',
      text: 'Передумови',
    },
    {
      type: 'ul',
      items: [
        'Модель заняття 08: `work/08-finetune/runs/grouped_C_s0/weights/best.pt`.',
        'Grouped split заняття 07: `work/07-data/data/grouped` і `out/manifest_split.csv`.',
        '`pip install onnx onnxruntime onnxslim`. GPU необов’язкова: усе, крім GPU-рядків, рахується на CPU.',
        'Робоча тека `work/11-edge/`: `detector.py`, `export.py`, `benchmark.py`, `lesson-11-starter.ipynb`.',
      ],
    },
    {
      type: 'h2',
      id: 'steps',
      text: 'Покроково',
    },
    {
      type: 'h3',
      text: '1. Експортуйте й квантуйте',
    },
    {
      type: 'code',
      lang: 'powershell',
      code: `cd work/11-edge
python detector.py --selftest
python benchmark.py --selftest
python export.py`,
    },
    {
      type: 'p',
      text: '`export.py` створює шість моделей у `models/` і таблицю `out/models.csv`. Знайдіть у ній: який варіант найменший, скільки додалося вузлів `QuantizeLinear`/`DequantizeLinear`.',
    },
    {
      type: 'h3',
      text: '2. Запустіть бенчмарк',
    },
    {
      type: 'code',
      lang: 'powershell',
      code: `python benchmark.py                                # ~10–15 хв
python benchmark.py --only latency --threads 1 4   # лише швидкість`,
    },
    {
      type: 'p',
      text: 'Порядок важливий: спершу `out/parity.csv`. Якщо `fp32` не дав 29/29 — зупиніться й шукайте різницю в препроцесингу. Під час замірів latency нічого паралельно не запускайте.',
    },
    {
      type: 'h3',
      text: '3. Розберіть зламаний варіант',
    },
    {
      type: 'p',
      text: 'Ноутбук, розділ 2: виведіть сирий вихід `int8_full`, переконайтеся, що confidence — нулі, і порахуйте `round(0.53 / 4.94)`. Потім поясніть, навіщо `decode_nodes()` у `export.py`.',
    },
    {
      type: 'h3',
      text: '4. Знайдіть, де втрачається якість',
    },
    {
      type: 'p',
      text: 'Порівняйте `val_mAP50` і `mAP50` у `out/quality.csv`, подивіться на інтервал `dF1_lo…dF1_hi`, а тоді відкрийте `out/quality_series.csv`. У нас уся історія — в серії `location`.',
    },
    {
      type: 'h3',
      text: '5. Дослідіть калібрування',
    },
    {
      type: 'p',
      text: 'Запустіть `python export.py --calib 300` і порівняйте **val** mAP50 зі 100 кадрами. Після досліду поверніть 100. Не обирайте конфігурацію за test — це той самий витік, що й у занятті 07.',
    },
    {
      type: 'h3',
      text: '6. Оберіть варіант',
    },
    {
      type: 'p',
      text: 'Для борту, ноутбука в полі й пакетної обробки на GPU — три різні відповіді. Кожну підкріпіть двома числами з `out/benchmark.csv` або `out/latency.csv`.',
    },
    {
      type: 'h2',
      id: 'checklist',
      text: 'Чекліст',
    },
    {
      type: 'checklist',
      items: [
        'ONNX експортовано, збіг із PyTorch перевірено (`out/parity.csv`).',
        'Пояснено, чому `int8_full` дає нульову confidence.',
        'Заміряно latency на CPU (1 і 6 потоків) і, якщо є, на GPU (batch 1 і 16).',
        'Пораховано mAP/F1 кожного варіанта, поріг обрано на val.',
        'Знайдено серію, де INT8 втрачає, і обрано варіант для борту.',
      ],
    },
    {
      type: 'h2',
      id: 'deliver',
      text: 'Що здати',
    },
    {
      type: 'p',
      text: '`work/11-edge/`: `out/models.csv`, `out/parity.csv`, `out/latency.csv`, `out/quality.csv`, `out/benchmark.csv`, `out/01_f1_by_series.png`, `out/02_tradeoff.png` і висновок.',
    },
    {
      type: 'h2',
      id: 'success',
      text: 'Критерії успіху',
    },
    {
      type: 'ul',
      items: [
        'Пояснюєте компроміс «розмір / швидкість / точність» числами, а не загальними словами.',
        'Знаєте, чому швидка й мала модель без перевірки mAP може бути повністю зламаною.',
        'Розрізняєте {{latency|latency}} і {{throughput|throughput}} й кажете, що важливіше для вашої задачі.',
        'Не переносите цифри ноутбука на {{jetson|Jetson}} чи Raspberry Pi.',
      ],
    },
  ],
}
