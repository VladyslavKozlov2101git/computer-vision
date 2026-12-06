import arch from './archive/detector-benchmark.js'
import small from './archive/sahi.js'

const archQuiz = arch.theory.find((block) => block.type === 'quiz')
const smallQuiz = small.theory.find((block) => block.type === 'quiz')
const mushroomIdea = arch.theory[16]
const magnifierIdea = small.theory[14]

export default {
  number: '06',
  slug: 'detector-architectures-sahi',
  title: 'Архітектури детекторів і дрібні об’єкти: YOLO, DETR, SAHI',
  subtitle: 'Backbone → neck → head, NMS/DETR і тайлінг проти 3,74 м',
  eyebrow: 'Заняття 06',
  time: '60 хв теорії · 120 хв практики',
  source: 'Beetroot Academy, заняття 6 · personal-course/04–05',
  tags: ['DETR', 'SAHI', 'benchmark'],
  result:
    'Порівняння YOLOv11, YOLO26-n, RT-DETR і SAHI/тайлінгу за mAP × latency і recall на ваших плитках.',
  theory: [
    {
      type: 'h2',
      id: 'meta',
      text: 'Мета й зв’язок із дисертацією',
    },
    {
      type: 'p',
      text: 'У тезах ви пишете «YOLOv11 та експериментальні ітерації YOLO26». Щоб це було доказово, потрібна таблиця `mAP × latency × розмір` на **ваших** даних і залізі, а не цифри з чужих статей.',
    },
    {
      type: 'p',
      text: 'Ваші вирви — {{small-objects}}: найменша 3,74 м, повнота 65–82 %. Тому друга половина заняття — {{tiling}} і {{sahi}} як спосіб не втрачати дрібні плями.',
    },
    {
      type: 'callout',
      tone: 'goal',
      title: 'Результат заняття',
      text: 'Таблиця {{benchmark}} для YOLOv11, YOLO26-n, {{rt-detr|RT-DETR}} + порівняння {{sahi|SAHI}}, ручного {{tiling}} і `imgsz=1280` за {{recall}} і {{latency}}.',
    },
    ...arch.theory.slice(4, 15),
    ...small.theory.slice(4, 13),
    {
      type: 'h2',
      id: 'plain',
      text: 'На пальцях',
    },
    mushroomIdea,
    magnifierIdea,
    {
      type: 'h2',
      id: 'quiz',
      text: 'Перевірка розуміння',
    },
    {
      type: 'quiz',
      items: [...archQuiz.items.slice(0, 3), ...smallQuiz.items.slice(0, 3)],
    },
    {
      type: 'h2',
      id: 'sources',
      text: 'Джерела',
    },
    {
      type: 'ul',
      items: [
        'Redmon et al. *YOLO*, 2016 — [arXiv:1506.02640](https://arxiv.org/abs/1506.02640).',
        'Carion et al. *DETR*, 2020 — [arXiv:2005.12872](https://arxiv.org/abs/2005.12872).',
        'Zhao et al. *RT-DETR*, 2023 — [arXiv:2304.08069](https://arxiv.org/abs/2304.08069).',
        'Akyon et al. *SAHI*, 2022 — [arXiv:2202.06934](https://arxiv.org/abs/2202.06934).',
        'Ultralytics Models — [docs.ultralytics.com](https://docs.ultralytics.com/models/).',
        'SAHI repo — [github.com/obss/sahi](https://github.com/obss/sahi).',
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
      text: '`work/06-architectures/`: скрипт замірів, таблиця `модель × mAP × latency`, графік {{pareto-front}}, конфіг {{sahi}} і висновок «що брати в продакшн».',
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
      text: 'Порівняти архітектури й стратегії для дрібних вирв в одних умовах: `mAP × latency` плюс {{recall}} і ціна тайлінгу.',
    },
    {
      type: 'h2',
      id: 'prep',
      text: 'Передумови',
    },
    {
      type: 'ul',
      items: [
        '`ultralytics`, `sahi`, `matplotlib`.',
        'Той самий `data.yaml` ({{grouped-split}}) і те саме залізо для всіх моделей.',
        '`VHR_28.07.2025_полігон.tif` для SAHI-прогону.',
      ],
    },
    {
      type: 'h2',
      id: 'steps',
      text: 'Покроково',
    },
    {
      type: 'h3',
      text: '1. Валідація моделей',
    },
    {
      type: 'code',
      lang: 'python',
      code: `from ultralytics import YOLO
for w in ["yolo11n.pt", "yolo26n.pt"]:
    m = YOLO(w)
    r = m.val(data="data.yaml", imgsz=640, conf=0.001)
    print(w, r.box.map50, r.box.map, r.speed)`,
    },
    {
      type: 'p',
      text: 'Додайте {{rt-detr|RT-DETR}} на тому самому `data.yaml`. Для YOLOv8/YOLO26/RT-DETR дивіться `model.info()` — параметри й розмір теж частина бенчмарку.',
    },
    {
      type: 'h3',
      text: '2. Latency з warmup',
    },
    {
      type: 'code',
      lang: 'python',
      code: `import time, numpy as np
def latency(model, img, n=50):
    for _ in range(5):
        model(img)
    t = []
    for _ in range(n):
        s = time.perf_counter(); model(img)
        t.append((time.perf_counter() - s) * 1000)
    return float(np.median(t))`,
    },
    {
      type: 'h3',
      text: '3. Заповніть таблицю',
    },
    {
      type: 'table',
      head: ['Модель', 'mAP@0.5', 'mAP@.5:.95', 'latency CPU', 'latency GPU', 'params', 'size'],
      rows: [
        ['YOLOv11', '', '', '', '', '', ''],
        ['YOLO26-n', '', '', '', '', '', ''],
        ['RT-DETR', '', '', '', '', '', ''],
      ],
    },
    {
      type: 'h3',
      text: '4. SAHI на полігоні',
    },
    {
      type: 'code',
      lang: 'python',
      code: `from sahi import AutoDetectionModel
from sahi.predict import get_sliced_prediction
det = AutoDetectionModel.from_pretrained(
    model_type="ultralytics",
    model_path="runs/craters/local-ft/weights/best.pt",
    confidence_threshold=0.45, device="cuda:0")
res = get_sliced_prediction(
    "VHR_28.07.2025_полігон.tif", det,
    slice_height=640, slice_width=640,
    overlap_height_ratio=0.15, overlap_width_ratio=0.15)
print(len(res.object_prediction_list))`,
    },
    {
      type: 'h3',
      text: '5. Порівняйте три стратегії',
    },
    {
      type: 'p',
      text: 'На тих самих вікнах порахуйте {{recall}} і хибні для: вашого {{tiling}}, {{sahi|SAHI}} і `imgsz=1280` без тайлінгу. Заповніть таблицю `метод | recall | FP | час на полігон`.',
    },
    {
      type: 'h3',
      text: '6. Побудуйте Парето',
    },
    {
      type: 'p',
      text: 'На графіку `mAP vs latency` позначте моделі; на графіку `recall vs час` — стратегії тайлінгу. Верхня ліва межа — {{pareto-front}}.',
    },
    {
      type: 'h2',
      id: 'checklist',
      text: 'Чекліст',
    },
    {
      type: 'checklist',
      items: [
        'Усі моделі на одній валідації, imgsz і залізі.',
        'Є warmup і медіана latency.',
        'Заповнено таблицю mAP × latency.',
        'SAHI запущено на полігоні.',
        'Пораховано recall/FP для трьох стратегій.',
        'Побудовано графік Парето.',
        'Є висновок для дисертації.',
      ],
    },
    {
      type: 'h2',
      id: 'deliver',
      text: 'Що здати',
    },
    {
      type: 'p',
      text: '`work/06-architectures/`: скрипт, таблиця, графік, конфіг SAHI, порівняння тайлінгу й висновок «що брати в продакшн».',
    },
    {
      type: 'h2',
      id: 'success',
      text: 'Критерії успіху',
    },
    {
      type: 'ul',
      items: [
        'Пояснюєте, що роблять {{backbone}}, {{neck}} і {{head}}.',
        'Розрізняєте {{nms}} і {{nms-free}}.',
        'Розумієте ціну {{tiling}} і коли достатньо більшого `imgsz`.',
        'Можете обґрунтувати вибір моделі числами, а не відчуттям.',
      ],
    },
  ],
}
