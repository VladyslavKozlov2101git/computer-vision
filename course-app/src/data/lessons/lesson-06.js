import arch from './archive/detector-benchmark.js'
import small from './archive/sahi.js'

const archQuiz = arch.theory.find((block) => block.type === 'quiz')
const smallQuiz = small.theory.find((block) => block.type === 'quiz')
const mushroomIdea = arch.theory[15]
const magnifierIdea = small.theory[15]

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
    ...arch.theory.slice(3, 14),
    ...small.theory.slice(4, 14),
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
      text: '6. Порахуйте FPS і throughput',
    },
    {
      type: 'p',
      text: '{{latency}} — це час одного запиту, а {{fps}} і {{throughput}} — скільки кадрів/об’єктів обробляєте за секунду. Для відео важливий стабільний FPS, для пакетної обробки — throughput на batch > 1.',
    },
    {
      type: 'code',
      lang: 'python',
      code: `measurements = [("yolo26n", 40), ("yolo26s", 100), ("yolo26m", 250)]
for model, latency_ms in measurements:
    print(f"{model:<10} {latency_ms:4.0f} ms  {1000 / latency_ms:5.1f} FPS")`,
    },
    {
      type: 'p',
      text: 'Порахуйте FPS для кожної моделі й окремо виміряйте throughput на batch 4–8. Не порівнюйте FPS з різних заліз і різних `imgsz`.',
    },
    {
      type: 'h3',
      text: '7. Перевірте imgsz: 640 / 1024 / 1280',
    },
    {
      type: 'p',
      text: 'Більший {{imgsz}} допомагає дрібним вирвам, але latency зростає приблизно квадратично. Перевірте це на одній моделі й одному залізі: `mAP50`, {{recall}} і latency для трьох значень.',
    },
    {
      type: 'code',
      lang: 'python',
      code: `for size in (640, 1024, 1280):
    m = YOLO("crater_exp.pt")
    r = m.val(data="data/craters.yaml", imgsz=size, conf=0.001)
    print(size, "mAP50", round(float(r.box.map50), 3),
          "recall", round(float(r.box.mr), 3),
          "inference_ms", round(r.speed["inference"], 1))`,
    },
    {
      type: 'h3',
      text: '8. Порівняйте конфіги SAHI',
    },
    {
      type: 'p',
      text: 'У {{sahi}} два головні параметри: розмір слайса й перекриття. Замалий slice губить контекст, завеликий — дрібні вирви; завелике overlap дає дублі й повільність. Перевірте щонайменше два конфіги.',
    },
    {
      type: 'code',
      lang: 'python',
      code: `from sahi import AutoDetectionModel
from sahi.predict import get_sliced_prediction

det = AutoDetectionModel.from_pretrained(
    model_type="ultralytics",
    model_path="../05-yolo/crater_exp.pt",
    confidence_threshold=0.25,
    device="cpu",
)
for slice_size in (640, 1024):
    for overlap in (0.15, 0.25):
        res = get_sliced_prediction(
            "data/vhr_crop.png", det,
            slice_height=slice_size, slice_width=slice_size,
            overlap_height_ratio=overlap, overlap_width_ratio=overlap,
            verbose=0,
        )
        print(slice_size, overlap, len(res.object_prediction_list))`,
    },
    {
      type: 'table',
      head: ['Slice', 'Overlap', 'Детекцій', 'Час, с', 'FP на фонах'],
      rows: [
        ['640', '0.15', '', '', ''],
        ['640', '0.25', '', '', ''],
        ['1024', '0.15', '', '', ''],
        ['1024', '0.25', '', '', ''],
      ],
    },
    {
      type: 'h3',
      text: '9. Порахуйте recall і FP вручну',
    },
    {
      type: 'p',
      text: 'Візьміть 3–5 вікон (наприклад, 170×170 м або 2500×2500 пкс), порахуйте вирви очима й порахуйте {{recall}} та хибні спрацювання. FP рахуйте на негативних вікнах, а не на тих самих, де є вирви.',
    },
    {
      type: 'code',
      lang: 'python',
      code: `manual = {"window_1": 10, "window_2": 8, "window_3": 3}
detected = {"window_1": 7, "window_2": 6, "window_3": 3}

tp = sum(min(detected[k], manual[k]) for k in manual)
fn = sum(manual.values()) - tp
fp = sum(max(0, detected[k] - manual[k]) for k in manual)
recall = tp / (tp + fn) if tp + fn else 0
print("TP", tp, "FN", fn, "FP(на цих вікнах)", fp, "recall", round(recall, 3))`,
    },
    {
      type: 'h3',
      text: '10. Оцініть ціну тайлінгу на повному полігоні',
    },
    {
      type: 'p',
      text: 'Порахуйте кількість слайсів для повного VHR-полігона 6897×10683 і помножте на latency одного слайса. Це покаже, чи витримає ваш продакшн-бюджет {{tiling}}.',
    },
    {
      type: 'code',
      lang: 'python',
      code: `import math

W, H = 6897, 10683
slice_size, overlap = 640, 0.2
stride = slice_size * (1 - overlap)
nx = math.ceil((W - slice_size) / stride) + 1
ny = math.ceil((H - slice_size) / stride) + 1
print("слайсів:", nx * ny)   # ~? перевірте самі
print("час, с:", nx * ny * 0.04)  # 40 мс на слайс — підставте свій вимір`,
    },
    {
      type: 'p',
      text: 'Порівняйте цей час із full-image на `imgsz=1280`. Якщо тайлінг дорожчий у 20–30 разів, він має сенс лише там, де пропущена вирва дорожча за цю ціну.',
    },
    {
      type: 'h3',
      text: '11. Парето і висновок',
    },
    {
      type: 'p',
      text: 'На графіку `mAP vs latency` позначте моделі; на графіку `recall vs час` — стратегії тайлінгу. Верхня ліва межа — {{pareto-front}}. Додайте обмеження продакшну: CPU/GPU, допустимий FPS, ціна FP і FN.',
    },
    {
      type: 'table',
      head: ['Модель / метод', 'mAP50', 'Recall', 'Latency', 'FP', 'Висновок'],
      rows: [
        ['YOLO26-n', '', '', '', '', ''],
        ['RT-DETR', '', '', '', '', ''],
        ['SAHI 640', '', '', '', '', ''],
        ['imgsz=1280', '', '', '', '', ''],
      ],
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
        'Пораховано FPS/throughput.',
        'Перевірено imgsz 640 / 1024 / 1280.',
        'Заповнено таблицю mAP × latency.',
        'SAHI запущено на полігоні, порівняно ≥2 конфіги slice/overlap.',
        'Пораховано recall/FP для трьох стратегій на ручних вікнах.',
        'Оцінено час тайлінгу на повному полігоні.',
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
      text: '`work/06-architectures/`: скрипт замірів, `benchmark.csv`, `val_metrics.csv`, `sahi_configs.csv`, `manual_windows.csv`, графік Парето, overlay і висновок «що брати в продакшн».',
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
