export default {
  number: '08',
  slug: 'edge-onnx-quantization',
  title: 'Edge AI: ONNX, квантизація, бенчмарк',
  subtitle: 'Від .pt до INT8 на борту: формат × розмір × latency × mAP',
  eyebrow: 'Заняття 08',
  time: '50 хв теорії · 90 хв практики',
  source: 'personal-course/08-edge-onnx-quantization',
  tags: ['ONNX', 'INT8', 'edge'],
  result:
    'ONNX-модель + FP16/INT8 варіанти + таблиця «формат × розмір × latency × mAP».',
  theory: [
    {
      type: 'h2',
      id: 'meta',
      num: '01',
      text: 'Мета й зв’язок із дисертацією',
    },
    {
      type: 'p',
      text: 'У статті «інтеграція в бортові системи БпЛА» поки **декларація**. Заняття перетворює її на виміряний результат: експорт моделі, запуск через {{onnx-runtime}}, {{quantization}}, чесний {{benchmark}} `latency × mAP`.',
    },
    {
      type: 'callout',
      tone: 'goal',
      title: 'Результат заняття',
      text: '{{onnx|ONNX}}-модель + FP16/INT8 варіанти + таблиця «формат × розмір × latency × mAP».',
    },
    {
      type: 'h2',
      id: 'onnx',
      num: '02',
      text: 'ONNX',
    },
    {
      type: 'p',
      text: '{{onnx|ONNX}} — відкритий формат графа моделі, «PDF для нейромереж». Експортуємо `.pt → ONNX`, виконуємо через {{onnx-runtime}} (провайдери: CPU, CUDA, TensorRT). Це дає портабельність і незалежність від PyTorch у продакшені.',
    },
    {
      type: 'h2',
      id: 'quantization',
      num: '03',
      text: 'Квантизація',
    },
    {
      type: 'ul',
      items: [
        '**FP32** — еталон.',
        '**{{fp16}}** — удвічі менше пам’яті, прискорення на Tensor Cores, майже без втрат.',
        '**{{int8}}** — у 4× менше за FP32, найбільший виграш на edge/NPU, потрібна {{calibration}}.',
        '**{{ptq}}** — після навчання (швидко); **{{qat}}** — під час навчання (точніше).',
      ],
    },
    {
      type: 'h2',
      id: 'metrics',
      num: '04',
      text: 'Latency, throughput, енергія',
    },
    {
      type: 'p',
      text: 'Для БпЛА критичні {{latency}} (затримка кадру) і енергія на {{inference}}, для пакетної обробки — {{throughput}}. Міряти **на цільовому залізі**, а не на десктопі.',
    },
    {
      type: 'h2',
      id: 'hardware',
      num: '05',
      text: 'Залізо',
    },
    {
      type: 'ul',
      items: [
        '**{{jetson}}** (Nano/Orin) — GPU + CUDA/{{tensorrt}}, тягне важчі моделі.',
        '**Raspberry Pi** — слабкий CPU, потрібні легкі моделі або {{quantization}}, часто + {{npu}} (Hailo).',
        '**{{npu}}** — спеціалізований прискорювач, дуже ефективний на {{int8}}, але свій SDK.',
      ],
    },
    {
      type: 'h2',
      id: 'plain',
      num: '06',
      text: 'На пальцях',
    },
    {
      type: 'callout',
      tone: 'idea',
      title: 'RAW, JPEG і стиснення',
      text: 'FP32 — це **RAW-фото**: максимум деталей, великий файл. {{fp16}} — якісний **JPEG**: майже те саме око, удвічі менше. {{int8}} — сильне стиснення: файл маленький і летить швидко, але дрібні деталі можуть постраждати. Для дрона, де важить кожен грам і мілісекунда, це і є головний компроміс.',
    },
    {
      type: 'h2',
      id: 'quiz',
      num: '07',
      text: 'Перевірка розуміння',
    },
    {
      type: 'quiz',
      items: [
        {
          q: 'Навіщо експортувати модель в ONNX?',
          a: 'Портабельність: запуск без PyTorch, на різному залізі через {{onnx-runtime}} і провайдери.',
        },
        {
          q: 'Чим FP16 відрізняється від INT8 за точністю й виграшем?',
          a: '{{fp16}} майже без втрат, ×2 менше пам’яті; {{int8}} дає більший виграш і менший розмір, але потребує {{calibration}} й може втратити mAP.',
        },
        {
          q: 'Що таке калібровка для INT8?',
          a: 'Визначення діапазонів активацій на репрезентативних даних, щоб {{int8}} не «обрізав» значення.',
        },
        {
          q: 'Чому latency міряють на цільовому залізі?',
          a: 'Швидкість залежить від CPU/GPU/{{npu}}, пам’яті й провайдера; десктопні цифри не переносяться на {{edge-ai}}.',
        },
        {
          q: 'Що обрати для БпЛА: latency чи throughput як головну метрику?',
          a: '{{latency}} (затримка кадру в реальному часі) — для бортового відеопотоку.',
        },
      ],
    },
    {
      type: 'h2',
      id: 'sources',
      num: '08',
      text: 'Джерела',
    },
    {
      type: 'ul',
      items: [
        'ONNX — [onnx.ai](https://onnx.ai/) · ONNX Runtime — [onnxruntime.ai/docs](https://onnxruntime.ai/docs/).',
        'NVIDIA TensorRT — [docs.nvidia.com/deeplearning/tensorrt](https://docs.nvidia.com/deeplearning/tensorrt/).',
        'Jacob et al. *Quantization...*, 2018 — [arXiv:1712.05877](https://arxiv.org/abs/1712.05877).',
        'Ultralytics Export — [docs.ultralytics.com](https://docs.ultralytics.com/modes/export/).',
      ],
    },
    {
      type: 'h2',
      id: 'artifact',
      num: '09',
      text: 'Артефакт заняття',
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'Що здати',
      text: '`work/08-edge/`: `.onnx`, квантизований `.onnx`/`.engine`, скрипт бенчмарку, таблиця `формат×розмір×latency×mAP`, висновок для розділу «Production/БпЛА».',
    },
  ],
  practice: [
    {
      type: 'h2',
      id: 'goal',
      num: '01',
      text: 'Мета практики',
    },
    {
      type: 'p',
      text: 'Довести edge-придатність числами: {{onnx|ONNX}} + FP16/INT8 + таблиця `формат × розмір × latency × mAP`.',
    },
    {
      type: 'h2',
      id: 'prep',
      num: '02',
      text: 'Передумови',
    },
    {
      type: 'ul',
      items: [
        '`ultralytics`, `onnx`, `onnxruntime`.',
        'Бажано цільове залізо ({{jetson}}/CPU) або хоча б CPU.',
      ],
    },
    {
      type: 'h2',
      id: 'steps',
      num: '03',
      text: 'Покроково',
    },
    {
      type: 'h3',
      text: '1. Експорт',
    },
    {
      type: 'code',
      lang: 'python',
      code: `from ultralytics import YOLO
m = YOLO("runs/craters/local-ft/weights/best.pt")
m.export(format="onnx", opset=17, dynamic=True)`,
    },
    {
      type: 'h3',
      text: '2. Перевірка збігу виходів',
    },
    {
      type: 'p',
      text: 'Порівняйте вихід {{onnx|ONNX}} і PyTorch на 5 входах: максимальна різниця має бути < 1e-3.',
    },
    {
      type: 'h3',
      text: '3. INT8 (динамічна)',
    },
    {
      type: 'code',
      lang: 'python',
      code: `from onnxruntime.quantization import quantize_dynamic, QuantType
quantize_dynamic("best.onnx", "best_int8.onnx", weight_type=QuantType.QInt8)`,
    },
    {
      type: 'h3',
      text: '4. FP16/engine на GPU',
    },
    {
      type: 'p',
      text: '`m.export(format="engine", half=True)` ({{tensorrt}}) — для {{jetson}} або NVIDIA GPU.',
    },
    {
      type: 'h3',
      text: '5. Бенчмарк із warmup',
    },
    {
      type: 'p',
      text: 'Як у занятті 5: {{warmup}}, потім медіана {{latency}} на N прогонах. Окремо CPU і GPU.',
    },
    {
      type: 'h3',
      text: '6. Порахуйте mAP',
    },
    {
      type: 'p',
      text: 'Кожен варіант — на тій самій валідації. Втрата mAP — це ціна {{quantization}}.',
    },
    {
      type: 'h3',
      text: '7. Заповніть таблицю',
    },
    {
      type: 'table',
      head: ['Формат', 'Розмір', 'latency CPU', 'latency GPU', 'FPS', 'mAP@0.5', 'Втрата mAP'],
      rows: [
        ['FP32', '', '', '', '', '', '—'],
        ['FP16', '', '', '', '', '', ''],
        ['INT8', '', '', '', '', '', ''],
      ],
    },
    {
      type: 'h2',
      id: 'checklist',
      num: '04',
      text: 'Чекліст',
    },
    {
      type: 'checklist',
      items: [
        'ONNX експортовано.',
        'Збіг виходів перевірено.',
        'Отримано FP16/INT8.',
        'Заміряно latency/throughput.',
        'Пораховано mAP кожного варіанта.',
        'Заповнено таблицю й обрано варіант для борту.',
      ],
    },
    {
      type: 'h2',
      id: 'deliver',
      num: '05',
      text: 'Що здати',
    },
    {
      type: 'p',
      text: '`work/08-edge/`: `.onnx`, `.onnx`/`.engine` FP16/INT8, скрипт бенчмарку, таблиця, висновок.',
    },
    {
      type: 'h2',
      id: 'success',
      num: '06',
      text: 'Критерії успіху',
    },
    {
      type: 'ul',
      items: [
        'Розумієте компроміс «розмір/швидкість/точність».',
        'Можете пояснити, навіщо {{calibration}} для {{int8}} і чому {{latency}} міряють на edge.',
      ],
    },
  ],
}
