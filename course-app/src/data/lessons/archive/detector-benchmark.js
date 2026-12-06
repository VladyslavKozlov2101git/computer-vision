export default {
  number: '05',
  slug: 'detector-benchmark',
  title: 'Архітектури детекторів і чесний бенчмарк',
  subtitle: 'YOLOv11, YOLO26-n, RT-DETR: mAP × latency × розмір на ваших даних',
  eyebrow: 'Заняття 05',
  time: '50 хв теорії · 90 хв практики',
  source: 'personal-course/05-detector-benchmark',
  tags: ['DETR', 'NMS', 'benchmark'],
  result:
    'Таблиця порівняння YOLOv11, YOLO26-n, RT-DETR (і за бажанням YOLOv8) на ваших плитках.',
  theory: [
    {
      type: 'h2',
      id: 'meta',
      num: '01',
      text: 'Мета й зв’язок із дисертацією',
    },
    {
      type: 'p',
      text: 'У тезах ви пишете «YOLOv11 та експериментальні ітерації YOLO26». Щоб це було доказово, потрібна таблиця `mAP × latency × розмір` на **ваших** даних і залізі — а не цифри з чужих статей.',
    },
    {
      type: 'callout',
      tone: 'goal',
      title: 'Результат заняття',
      text: 'Таблиця порівняння YOLOv11, YOLO26-n, RT-DETR (і, за бажанням, YOLOv8) на ваших {{tile}}.',
    },
    {
      type: 'h2',
      id: 'anatomy',
      num: '02',
      text: 'Будова детектора',
    },
    {
      type: 'ul',
      items: [
        '**{{backbone}}** — витягує ознаки (CSPDarknet у YOLO).',
        '**{{neck}}** — зливає ознаки різних масштабів (FPN/PAN).',
        '**{{head}}** — передбачає класи й рамки.',
      ],
    },
    {
      type: 'h2',
      id: 'stages',
      num: '03',
      text: 'Одностадійні vs двостадійні',
    },
    {
      type: 'p',
      text: 'YOLO — {{one-stage}} (одразу рамки й класи, швидко). Faster R-CNN — {{two-stage}} (спершу регіони-кандидати). YOLO виграє за швидкістю.',
    },
    {
      type: 'h2',
      id: 'nms',
      num: '04',
      text: 'Anchor-free і NMS',
    },
    {
      type: 'ul',
      items: [
        '**{{anchor-free}}** — передбачення без наперед заданих якорів (простіше).',
        '**{{nms}}** (non-max suppression) — прибирає дублі рамок; додає постпроцес і {{latency}}.',
        '**{{nms-free}}** — частина нових моделей ({{detr}}, {{rt-detr}}, YOLO26 за заявою) усуває NMS.',
      ],
    },
    {
      type: 'h2',
      id: 'detr',
      num: '05',
      text: 'DETR і RT-DETR',
    },
    {
      type: 'ul',
      items: [
        '**{{detr}}** — трансформер, детекція як set prediction, Hungarian matching, без якорів і NMS; але повільна збіжність.',
        '**{{rt-detr}}** — реального часу: ефективний енкодер + IoU-aware, конкурент YOLO за `mAP × latency`.',
      ],
    },
    {
      type: 'h2',
      id: 'method',
      num: '06',
      text: 'Методологія бенчмарку',
    },
    {
      type: 'p',
      text: 'Фіксуйте: одна валідація, однаковий `imgsz`, batch, розмір входу, {{warmup}}, усереднення {{latency}}, те саме залізо. Порівнюйте `mAP@0.5`, `mAP@[.5:.95]`, {{latency}} (мс/кадр), {{throughput}} (FPS), розмір ваг, {{params}}.',
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'Latency ≠ throughput',
      text: '{{latency}} — затримка одного запиту; {{throughput}} — скільки за секунду. Для БпЛА критична {{latency}}, для пакетної обробки — {{throughput}}.',
    },
    {
      type: 'h2',
      id: 'plain',
      num: '07',
      text: 'На пальцях',
    },
    {
      type: 'callout',
      tone: 'idea',
      title: 'Три бригади грибників',
      text: 'Одна бригада (YOLO) біжить швидко й хапає все схоже. Друга (RT-DETR) йде уважніше, але теж швидко. Третя (DETR) дуже уважна, але повільна. Порівнювати чесно можна лише в **одному лісі, з однаковим кошиком і секундоміром**. Інакше «більше грибів» нічого не означає.',
    },
    {
      type: 'h2',
      id: 'quiz',
      num: '08',
      text: 'Перевірка розуміння',
    },
    {
      type: 'quiz',
      items: [
        {
          q: 'Що робить neck у детекторі?',
          a: 'Зливає ознаки різних масштабів (FPN/PAN), щоб ловити і великі, і дрібні об’єкти.',
        },
        {
          q: 'Чим anchor-free відрізняється від anchor-based?',
          a: '{{anchor-free}} передбачає об’єкт без наперед заданих «якорів» різних розмірів і пропорцій.',
        },
        {
          q: 'Що таке NMS і чому NMS-free — перевага?',
          a: '{{nms}} прибирає дублі рамок за {{iou}}; {{nms-free}} усуває цей постпроцес → простіше й стабільніше за {{latency}}.',
        },
        {
          q: 'Чим latency відрізняється від throughput?',
          a: '{{latency}} — час на один кадр; {{throughput}} — кадрів за секунду.',
        },
        {
          q: 'Чому не можна порівнювати mAP із різних статей напряму?',
          a: 'Різні дані, роздільності, залізо, версії метрик — цифри несумісні; потрібен власний {{benchmark}}.',
        },
      ],
    },
    {
      type: 'h2',
      id: 'sources',
      num: '09',
      text: 'Джерела',
    },
    {
      type: 'ul',
      items: [
        'Redmon et al. *YOLO*, 2016 — [arXiv:1506.02640](https://arxiv.org/abs/1506.02640).',
        'Carion et al. *DETR*, 2020 — [arXiv:2005.12872](https://arxiv.org/abs/2005.12872).',
        'Zhao et al. *RT-DETR*, 2023 — [arXiv:2304.08069](https://arxiv.org/abs/2304.08069).',
        'Ultralytics Models — [docs.ultralytics.com](https://docs.ultralytics.com/models/).',
        'RT-DETR repo — [github.com/lyuwenyu/RT-DETR](https://github.com/lyuwenyu/RT-DETR).',
      ],
    },
    {
      type: 'h2',
      id: 'artifact',
      num: '10',
      text: 'Артефакт заняття',
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'Що здати',
      text: '`work/05-benchmark/`: скрипт замірів, таблиця моделей, графік `mAP vs latency` ({{pareto-front}}), висновок для розділу 2/3.',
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
      text: 'Побудувати власну таблицю `mAP × latency` для 3–4 моделей і графік «{{pareto-front}}».',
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
        '`ultralytics`, `matplotlib`.',
        'Той самий `data.yaml` ({{grouped-split}}) і те саме залізо для всіх моделей.',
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
      text: '1. Валідація моделей',
    },
    {
      type: 'code',
      lang: 'python',
      code: `from ultralytics import YOLO
for w in ["yolo11n.pt","yolo26n.pt"]:
    m = YOLO(w)
    r = m.val(data="data.yaml", imgsz=640, conf=0.001)
    print(w, r.box.map50, r.box.map, r.speed, r.model.info())`,
    },
    {
      type: 'h3',
      text: '2. Додайте RT-DETR',
    },
    {
      type: 'p',
      text: 'Візьміть {{rt-detr}} checkpoint Ultralytics або офіційного репо й валідуйте на тому самому `data.yaml`.',
    },
    {
      type: 'h3',
      text: '3. Hardware-бенчмарк із розігрівом',
    },
    {
      type: 'code',
      lang: 'python',
      code: `import time, numpy as np
def latency(model, img, n=50):
    for _ in range(5): model(img)          # warmup
    t=[]
    for _ in range(n):
        s=time.perf_counter(); model(img); t.append((time.perf_counter()-s)*1000)
    return float(np.median(t))`,
    },
    {
      type: 'h3',
      text: '4. Заміряйте окремо на CPU і GPU',
    },
    {
      type: 'p',
      text: 'Не змішуйте цифри: {{latency}} на CPU і GPU — різні сценарії деплою.',
    },
    {
      type: 'h3',
      text: '5. Заповніть таблицю',
    },
    {
      type: 'table',
      head: ['Модель', 'mAP@0.5', 'mAP@.5:.95', 'latency CPU', 'latency GPU', 'FPS', 'params', 'size'],
      rows: [
        ['YOLOv11', '', '', '', '', '', '', ''],
        ['YOLO26-n', '', '', '', '', '', '', ''],
        ['RT-DETR', '', '', '', '', '', '', ''],
      ],
    },
    {
      type: 'h3',
      text: '6. Побудуйте графік',
    },
    {
      type: 'p',
      text: '`mAP vs latency`, кожна точка — модель. Верхня ліва межа — {{pareto-front}}: що вигідно брати для дисертації.',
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
        'Усі моделі на одній валідації, `imgsz`, залізі.',
        'Є warmup і медіана latency.',
        'Пораховано FPS.',
        'Заповнено таблицю.',
        'Побудовано графік Парето.',
        'Є висновок для дисертації.',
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
      text: '`work/05-benchmark/`: скрипт замірів, таблиця, графік, висновок «яка модель і чому».',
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
        'Пояснюєте різницю {{latency}} vs {{throughput}}.',
        'Не порівнюєте цифри з різних статей або заліза.',
      ],
    },
  ],
}
