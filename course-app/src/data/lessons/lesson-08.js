import validation from './archive/validation-metrics.js'
import transfer from './archive/transfer-yolo.js'

const validationQuiz = validation.theory.find((block) => block.type === 'quiz')
const transferQuiz = transfer.theory.find((block) => block.type === 'quiz')
const shooterIdea = validation.theory[18]

export default {
  number: '08',
  slug: 'yolo-finetune-validation',
  title: 'Fine-tuning YOLO і валідація без витоку',
  subtitle: 'Від /9 → /15 до чесних mAP, precision/recall/F1 і аналізу помилок',
  eyebrow: 'Заняття 08',
  time: '60 хв теорії · 120 хв практики',
  source: 'Beetroot Academy, заняття 8 · personal-course/02–03',
  tags: ['fine-tuning', 'mAP', 'grouped split'],
  result:
    'Локально дотренована модель + звіт mAP/P/R/F1 за grouped split і аналіз помилок за типами.',
  theory: [
    {
      type: 'h2',
      id: 'meta',
      text: 'Мета й зв’язок із дисертацією',
    },
    {
      type: 'p',
      text: 'Ваш шлях `/9 (YOLOv11) → /15 (YOLO26-n)` — це {{fine-tuning}} із previous {{checkpoint}}. Тепер треба зробити його локальним і **доказовим**: свої {{hyperparameters}}, свої криві, чесна валідація.',
    },
    {
      type: 'p',
      text: 'У `README` плиток прямо сказано: mAP у статтю не ставити, бо 15 позитивів перекриваються на 83 %, і випадковий split завищує метрику. Тут ми виправляємо це через {{grouped-split}}.',
    },
    {
      type: 'callout',
      tone: 'goal',
      title: 'Результат заняття',
      text: 'Локально дотренована модель + звіт `mAP@0.5`, `mAP@[.5:.95]`, `precision/recall/F1` за {{grouped-split}} і розклад помилок за типами.',
    },
    {
      type: 'h2',
      id: 'hyper',
      text: 'Гіперпараметри fine-tuning',
    },
    ...transfer.theory.slice(15, 17),
    {
      type: 'h2',
      id: 'curves',
      text: 'Криві train/val',
    },
    ...transfer.theory.slice(13, 15),
    ...validation.theory.slice(4, 17),
    {
      type: 'h2',
      id: 'plain',
      text: 'На пальцях',
    },
    shooterIdea,
    {
      type: 'h2',
      id: 'quiz',
      text: 'Перевірка розуміння',
    },
    {
      type: 'quiz',
      items: [...validationQuiz.items, transferQuiz.items[0]],
    },
    {
      type: 'h2',
      id: 'sources',
      text: 'Джерела',
    },
    {
      type: 'ul',
      items: [
        'Ultralytics Train — [docs.ultralytics.com](https://docs.ultralytics.com/modes/train/).',
        'Ultralytics Val — [docs.ultralytics.com](https://docs.ultralytics.com/modes/val/).',
        'Lin et al. *Microsoft COCO*, 2014 — [arXiv:1405.0312](https://arxiv.org/abs/1405.0312).',
        'COCO detection eval — [cocodataset.org/#detection-eval](https://cocodataset.org/#detection-eval).',
        'Beetroot Academy, заняття 8 «Fine-tuning YOLO на власних даних».',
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
      text: '`work/08-finetune/`: скрипт, `results.csv`, криві train/val, таблиця `conf | P | R | F1`, PR-крива, список категорій помилок і висновок для розділу 2.',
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
      text: 'Дотренувати YOLO26 на {{grouped-split}} і отримати чесні `mAP`, `precision/recall/F1` та розклад помилок.',
    },
    {
      type: 'h2',
      id: 'prep',
      text: 'Передумови',
    },
    {
      type: 'ul',
      items: [
        '{{dataset}} у YOLO-форматі + `data.yaml` із grouped split.',
        'PyTorch + {{ultralytics}}, GPU (Colab або локально).',
      ],
    },
    {
      type: 'h2',
      id: 'steps',
      text: 'Покроково',
    },
    {
      type: 'h3',
      text: '1. Запустіть fine-tuning',
    },
    {
      type: 'code',
      lang: 'python',
      code: `from ultralytics import YOLO
m = YOLO("yolo26n.pt")
m.train(data="data.yaml", epochs=100, imgsz=640, batch=16,
        lr0=0.001, weight_decay=0.0005,
        degrees=15, fliplr=0.5, flipud=0.5, hsv_v=0.15, noise=0.01,
        project="runs/craters", name="local-ft", seed=42)`,
    },
    {
      type: 'h3',
      text: '2. Побудуйте криві',
    },
    {
      type: 'p',
      text: 'Візьміть `runs/craters/local-ft/results.csv` і побудуйте train/val {{loss}}. Шукайте розрив, а не лише фінальне число.',
    },
    {
      type: 'h3',
      text: '3. Три режими',
    },
    {
      type: 'p',
      text: 'Порівняйте: **A** — з нуля, **B** — {{freeze}} backbone (`freeze=10`), **C** — {{fine-tuning}} усього backbone. Порівняйте `val mAP` і швидкість збіжності.',
    },
    {
      type: 'h3',
      text: '4. Валідація',
    },
    {
      type: 'code',
      lang: 'python',
      code: `m = YOLO("runs/craters/local-ft/weights/best.pt")
r = m.val(data="data.yaml", imgsz=640, conf=0.001, iou=0.6)
print("mAP50", r.box.map50, "mAP", r.box.map, "P", r.box.mp, "R", r.box.mr)`,
    },
    {
      type: 'h3',
      text: '5. Таблиця порогів',
    },
    {
      type: 'code',
      lang: 'python',
      code: `for c in [0.25, 0.35, 0.45, 0.60]:
    rr = m.val(data="data.yaml", conf=c)
    p, rec = rr.box.mp, rr.box.mr
    print(c, p, rec, 2*p*rec/(p+rec+1e-9))`,
    },
    {
      type: 'h3',
      text: '6. Аналіз помилок',
    },
    {
      type: 'p',
      text: 'Вивантажте FP і FN та розсортуйте: тінь/кущ, дрібне, межа тайла, інше. Відкрийте {{pr-curve}} з теки запуску й обґрунтуйте робочий поріг `conf` (у вас — 0,45).',
    },
    {
      type: 'h2',
      id: 'checklist',
      text: 'Чекліст',
    },
    {
      type: 'checklist',
      items: [
        'Fine-tuning завершився, є `best.pt`.',
        'Побудовані криві train/val.',
        'Виконано 3 режими A/B/C і порівняно.',
        'Отримано mAP@0.5 і mAP@[.5:.95] на grouped split.',
        'Заповнено таблицю `conf | P | R | F1`.',
        'Є список категорій помилок і вибір порогу.',
      ],
    },
    {
      type: 'h2',
      id: 'deliver',
      text: 'Що здати',
    },
    {
      type: 'p',
      text: '`work/08-finetune/`: скрипт, `results.csv`, криві, таблиця режимів, таблиця порогів, PR-крива, перелік помилок і висновок.',
    },
    {
      type: 'h2',
      id: 'success',
      text: 'Критерії успіху',
    },
    {
      type: 'ul',
      items: [
        'Пояснюєте, чому малий lr при fine-tune.',
        'Можете захистити вибір порогу через P/R/F1.',
        'Розумієте, чому випадковий split завищував {{map}}.',
      ],
    },
  ],
}
