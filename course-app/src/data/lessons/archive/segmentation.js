export default {
  number: '06',
  slug: 'segmentation-sam',
  title: 'Сегментація: YOLO26-seg, SAM і точніша площа',
  subtitle: 'Маска замість bbox × 0,51 — чесніша площа й обсяг',
  eyebrow: 'Заняття 06',
  time: '45 хв теорії · 90 хв практики',
  source: 'personal-course/06-segmentation-sam',
  tags: ['segmentation', 'SAM', 'masks'],
  result:
    'Маска зони бомбтурбації для тестових ділянок + порівняння обсягу «bbox-конус» vs «маска».',
  theory: [
    {
      type: 'h2',
      id: 'meta',
      num: '01',
      text: 'Мета й зв’язок із дисертацією',
    },
    {
      type: 'p',
      text: 'Зараз площу зони бомбтурбації ви отримуєте з рамки: `діаметр = bbox × 0,51`. Це наближення. {{segmentation}} дає {{mask}} плями напряму, тобто точнішу площу й обсяг, і дозволяє порівняти два методи як перевірку похибки.',
    },
    {
      type: 'callout',
      tone: 'goal',
      title: 'Результат заняття',
      text: '{{mask}} зони бомбтурбації для тестових ділянок + порівняння обсягу «bbox-конус» vs «{{mask}}».',
    },
    {
      type: 'h2',
      id: 'types',
      num: '02',
      text: 'Семантична vs інстанційна',
    },
    {
      type: 'ul',
      items: [
        '**{{semantic-segmentation}}** — кожен піксель має клас (усі вирви — один клас).',
        '**{{instance-segmentation}}** — кожен об’єкт окремо (вирва №1, №2, …). Це дає `YOLO26-seg`.',
      ],
    },
    {
      type: 'h2',
      id: 'mask',
      num: '03',
      text: 'Маска як булевий масив',
    },
    {
      type: 'p',
      text: '{{mask}} — `H×W` масив `True/False`. Площа = `mask.sum() × (м/пкс)²`, тобто через {{gsd}}. Накладання й перетин масок — це булеві операції (`&`, `|`).',
    },
    {
      type: 'h2',
      id: 'sam',
      num: '04',
      text: 'SAM (Segment Anything)',
    },
    {
      type: 'p',
      text: '{{sam|SAM}} — {{foundation-model}}: за {{prompt}} (точка, рамка, маска) повертає точну {{mask}} об’єкта, zero-shot. Не дає класу — лише межу. Тому гібрид: **YOLO локалізує → SAM уточнює маску**.',
    },
    {
      type: 'h2',
      id: 'choice',
      num: '05',
      text: 'Вибір методу',
    },
    {
      type: 'ul',
      items: [
        '`YOLO26-seg` — швидко, класи + маски, придатне для продакшн-пайплайну.',
        '`SAM` — дуже точні межі, але важкий і повільний; добре для уточнення та розмітки.',
        '`YOLO → SAM` — компроміс: швидкість детекції + точність {{mask}}.',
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
      title: 'Прямокутник vs олівець',
      text: 'Рамка — це коли ви обвели пляму **прямокутником** і кажете «десь тут». {{mask}} — коли обвели **олівцем по контуру**. Для площі й об’єму контур дає набагато чесніше число, особливо якщо пляма нерівна. SAM — дуже акуратний олівець, якому треба підказати, *де* обводити (рамка від YOLO).',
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
          q: 'Чим інстанційна сегментація відрізняється від семантичної?',
          a: '{{semantic-segmentation}} мітить класи пікселів, {{instance-segmentation}} розрізняє окремі об’єкти.',
        },
        {
          q: 'Як з булевої маски отримати площу в м²?',
          a: '`mask.sum()` (кількість пікселів) × квадрат просторової роздільності ({{gsd}}²).',
        },
        {
          q: 'Що SAM потребує на вході й чого він не дає?',
          a: '{{prompt}} (точка/рамка/маска); не дає семантичного класу — лише межу.',
        },
        {
          q: 'Чому гібрид `YOLO → SAM` практичний?',
          a: 'YOLO швидко знаходить об’єкти, SAM точно обводить — разом швидко й точно.',
        },
        {
          q: 'Чому маска точніша за `bbox × 0,51` для обсягу?',
          a: '{{mask}} враховує реальний контур, а {{bbox}} — прямокутник із фіксованим коефіцієнтом; нерівні або витягнуті плями дають похибку.',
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
        'Kirillov et al. *Segment Anything*, 2023 — [arXiv:2304.02643](https://arxiv.org/abs/2304.02643).',
        'Segment Anything repo — [github.com/facebookresearch/segment-anything](https://github.com/facebookresearch/segment-anything).',
        'Ultralytics Segment — [docs.ultralytics.com](https://docs.ultralytics.com/tasks/segment/).',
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
      text: '`work/06-segmentation/`: маски на тестових ділянках, таблиця «площа {{bbox}} vs {{mask}}», перерахований обсяг, висновок про похибку методу.',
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
      text: 'Отримати {{mask}} зони бомбтурбації й порівняти площу/обсяг із `bbox × 0,51`.',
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
        '`ultralytics` (+ `sam_b.pt` для {{sam|SAM}}).',
        '20–30 {{tile}}, розмічені **масками** (усю світлу пляму, не лише ядро).',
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
      text: '1. Розмітьте маски',
    },
    {
      type: 'p',
      text: 'У Roboflow/CVAT намалюйте {{polygon}} або instance-маски — усю світлу пляму, не лише ядро.',
    },
    {
      type: 'h3',
      text: '2. Варіант A — YOLO26-seg',
    },
    {
      type: 'code',
      lang: 'python',
      code: `from ultralytics import YOLO
m = YOLO("yolo26n-seg.pt")
m.train(data="data-seg.yaml", epochs=100, imgsz=640)
r = m("tile.jpg")
masks = r[0].masks.data`,
    },
    {
      type: 'h3',
      text: '3. Варіант B — YOLO → SAM',
    },
    {
      type: 'code',
      lang: 'python',
      code: `from ultralytics import YOLO, SAM
yolo = YOLO("runs/craters/local-ft/weights/best.pt")
sam = SAM("sam_b.pt")
boxes = yolo("tile.jpg")[0].boxes.xyxy
out = sam("tile.jpg", bboxes=boxes.tolist())`,
    },
    {
      type: 'h3',
      text: '4. Площа з маски',
    },
    {
      type: 'p',
      text: '`area_m2 = mask.sum() * gsd**2`, де `gsd` — метри на піксель ({{gsd}}).',
    },
    {
      type: 'h3',
      text: '5. Площа з рамки',
    },
    {
      type: 'p',
      text: '`bbox_area * 0.51**2` — як у вашому поточному пайплайні.',
    },
    {
      type: 'h3',
      text: '6. Порахуйте обсяг',
    },
    {
      type: 'p',
      text: 'Порахуйте обсяг для обох методів і порівняйте з `1 046 м³`. Різниця у відсотках — це і є похибка наближення `bbox × 0,51`.',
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
        'Маски розмічені (20–30 плиток).',
        'Модель сегментації або гібрид працює.',
        'Площа з маски порахована в м².',
        'Порівняння «bbox vs маска» для тих самих об’єктів.',
        'Перерахований обсяг і різниця у %.',
        'Висновок про похибку методу.',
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
      text: '`work/06-segmentation/`: маски, таблиця «площа {{bbox}} vs {{mask}}», перерахунок обсягу, висновок.',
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
        'Розумієте, чому {{mask}} точніша за прямокутник.',
        'Можете пояснити роль {{gsd}} у перерахунку площі.',
      ],
    },
  ],
}
