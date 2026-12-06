import base from './archive/segmentation.js'

const baseQuiz = base.theory.find((block) => block.type === 'quiz')
const baseIdea = base.theory[13]

const trackingTheory = [
  {
    type: 'h2',
    id: 'tracking',
    text: 'Трекінг: що це',
  },
  {
    type: 'p',
    text: '{{tracking}} — це зіставлення об’єктів між кадрами. Детектор дає {{bbox}} на кожному кадрі, а трекер присвоює стабільний `id` і веде об’єкт далі.',
  },
  {
    type: 'ul',
    items: [
      '**{{bytetrack}}** — швидкий і простий трекер, добре працює на щільних сценах.',
      '**{{botsort}}** — додає рух камери й зовнішній вигляд об’єкта, стійкіший до перекриттів.',
      '{{ultralytics}} інтегрує трекінг у `model.track()` із конфігами `bytetrack.yaml` / `botsort.yaml`.',
    ],
  },
  {
    type: 'code',
    lang: 'python',
    code: `from ultralytics import YOLO
m = YOLO("yolo26n.pt")
m.track(source="clip.mp4", tracker="bytetrack.yaml",
        persist=True, save=True)`,
  },
  {
    type: 'h2',
    id: 'line-crossing',
    text: 'Підрахунок перетину лінії',
  },
  {
    type: 'p',
    text: '{{line-crossing}} — практичний спосіб рахувати об’єкти на відео: коли центр рамки з `id` перетинає задану лінію, лічильник збільшується. Для ваших знімків різних дат трекінг радше допомагає зіставляти зміни, ніж рахувати потік.',
    },
  {
    type: 'p',
    text: 'Ключове — не рахувати той самий `id` двічі й не губити його при короткому перекритті. Тому {{bytetrack}} і {{botsort}} тримають історію руху.',
  },
]

const trackingPractice = [
  {
    type: 'h3',
    text: '7. Трекінг на відео',
  },
  {
    type: 'p',
    text: 'Запустіть {{tracking}} із {{bytetrack}} і {{botsort}} на тому самому відео. Порівняйте, скільки унікальних `id` бачить кожен трекер і де вони губляться.',
  },
  {
    type: 'code',
    lang: 'python',
    code: `from ultralytics import YOLO
for tracker in ["bytetrack.yaml", "botsort.yaml"]:
    m = YOLO("yolo26n.pt")
    m.track(source="clip.mp4", tracker=tracker, persist=True, save=True)`,
  },
  {
    type: 'h3',
    text: '8. Підрахунок перетину лінії',
  },
  {
    type: 'code',
    lang: 'python',
    code: `from ultralytics import YOLO

model = YOLO("yolo26n.pt")
line_y = 300
count, prev = 0, {}
for r in model.track("clip.mp4", tracker="bytetrack.yaml", stream=True, persist=True):
    if r.boxes.id is None:
        continue
    boxes = r.boxes.xyxy.cpu().numpy()
    ids = r.boxes.id.int().tolist()
    for box, tid in zip(boxes, ids):
        cy = (box[1] + box[3]) / 2
        if tid in prev and prev[tid] < line_y <= cy:
            count += 1
        prev[tid] = cy
print("crossed", count)`,
  },
  {
    type: 'p',
    text: 'Для {{line-crossing}} важливо, щоб лінія була нерухома, а камера — стабільна. Інакше трекер губить `id`, і лічильник бреше.',
  },
]

const checklistIndex = base.practice.findIndex((block) => block.id === 'checklist')
const deliverIndex = base.practice.findIndex((block) => block.id === 'deliver')
const successIndex = base.practice.findIndex((block) => block.id === 'success')
const baseChecklist = base.practice[checklistIndex + 1]
const baseSuccess = base.practice[successIndex + 1]

export default {
  ...base,
  number: '09',
  slug: 'segmentation-tracking',
  title: 'Сегментація та трекінг',
  subtitle: 'YOLO26-seg, SAM для точної площі + ByteTrack/BoT-SORT для відео',
  eyebrow: 'Заняття 09',
  time: '60 хв теорії · 120 хв практики',
  source: 'Beetroot Academy, заняття 9 · personal-course/06',
  tags: ['segmentation', 'SAM', 'tracking'],
  result:
    'Маска зони бомбтурбації + трекер із підрахунком перетинів на відео.',
  theory: [
    {
      type: 'h2',
      id: 'meta',
      text: 'Мета й зв’язок із дисертацією',
    },
    {
      type: 'p',
      text: 'Зараз площу зони бомбтурбації ви отримуєте з рамки: `діаметр = bbox × 0,51`. Це наближення. {{segmentation}} дає {{mask}} плями напряму, тобто точнішу площу й обсяг.',
    },
    {
      type: 'p',
      text: 'Друга частина заняття — {{tracking}}: зіставлення об’єктів між кадрами й підрахунок {{line-crossing}}. Для знімків різних дат це допомагає порівнювати зміни, для відео — рахувати потік.',
    },
    {
      type: 'callout',
      tone: 'goal',
      title: 'Результат заняття',
      text: '{{mask}} зони бомбтурбації + порівняння обсягу «bbox-конус» vs «{{mask}}» + трекер із підрахунком перетинів.',
    },
    ...base.theory.slice(4, 12),
    ...trackingTheory,
    {
      type: 'h2',
      id: 'plain',
      text: 'На пальцях',
    },
    baseIdea,
    {
      type: 'h2',
      id: 'quiz',
      text: 'Перевірка розуміння',
    },
    {
      type: 'quiz',
      items: [
        ...baseQuiz.items,
        {
          q: 'Чим трекінг відрізняється від детекції?',
          a: '{{detection}} знаходить об’єкти на кадрі, {{tracking}} зіставляє їх між кадрами й присвоює стабільний `id`.',
        },
        {
          q: 'Коли ByteTrack, а коли BoT-SORT?',
          a: '{{bytetrack}} простіший і швидший; {{botsort}} стійкіший до руху камери й перекриттів.',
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
        'Kirillov et al. *Segment Anything*, 2023 — [arXiv:2304.02643](https://arxiv.org/abs/2304.02643).',
        'Ultralytics Segment — [docs.ultralytics.com](https://docs.ultralytics.com/tasks/segment/).',
        'Ultralytics Track — [docs.ultralytics.com](https://docs.ultralytics.com/modes/track/).',
        'ByteTrack — [github.com/ifzhang/ByteTrack](https://github.com/ifzhang/ByteTrack).',
        'BoT-SORT — [github.com/NirAharon/BoT-SORT](https://github.com/NirAharon/BoT-SORT).',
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
      text: '`work/09-segmentation/`: маски, таблиця «площа bbox vs маска», перерахований обсяг, відео з трекером і підрахунком перетинів, висновок.',
    },
  ],
  practice: [
    ...base.practice.slice(0, checklistIndex),
    ...trackingPractice,
    base.practice[checklistIndex],
    {
      ...baseChecklist,
      items: [
        ...baseChecklist.items,
        'Трекер ByteTrack/BoT-SORT запущено на відео.',
        'Пораховано перетини лінії й перевірено, що id не дублюються.',
      ],
    },
    base.practice[deliverIndex],
    {
      type: 'p',
      text: '`work/09-segmentation/`: маски, таблиця «площа bbox vs маска», перерахунок обсягу, відео з трекером і висновок.',
    },
    base.practice[successIndex],
    {
      ...baseSuccess,
      items: [
        ...baseSuccess.items,
        'Розумієте, навіщо трекеру стабільний id і як він впливає на підрахунок.',
      ],
    },
  ],
}
