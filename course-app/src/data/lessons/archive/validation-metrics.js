export default {
  number: '02',
  slug: 'validation-metrics',
  title: 'Валідація без витоку: mAP, precision/recall, F1',
  subtitle: 'Чесні метрики за grouped split замість «візуальної перевірки»',
  eyebrow: 'Заняття 02',
  time: '50 хв теорії · 90 хв практики',
  source: 'personal-course/02-validation-metrics',
  tags: ['mAP', 'IoU', 'grouped split'],
  result:
    'Звіт mAP@0.5, mAP@[.5:.95] і precision/recall/F1 за grouped split — по полях і датах, а не по плитках.',
  theory: [
    {
      type: 'h2',
      id: 'meta',
      num: '01',
      text: 'Мета й зв’язок із дисертацією',
    },
    {
      type: 'p',
      text: 'У вашому `README` плиток прямо сказано: **mAP у статтю не ставити** — 15 позитивів перекриваються на 83 %, і випадковий split закидає дублікати у valid/test, завищуючи метрику.',
    },
    {
      type: 'p',
      text: 'Це чесна позиція, але вона лишає роботу без числової метрики якості. Заняття дає правильну {{grouped-split}} і метрики, які можна захистити.',
    },
    {
      type: 'callout',
      tone: 'goal',
      title: 'Результат заняття',
      text: 'Звіт `mAP@0.5`, `mAP@[.5:.95]`, `precision/recall/F1` за {{grouped-split}} — по полях і датах, а не по плитках.',
    },
    {
      type: 'h2',
      id: 'leakage',
      num: '02',
      text: 'Витік даних',
    },
    {
      type: 'p',
      text: 'Якщо сусідні {{tile}} перекриваються або це той самий клаптик у різні дати, вони не незалежні. Потрапляння «близнюка» у train і valid — це {{data-leakage}}, і метрика стає оптимістичною.',
    },
    {
      type: 'p',
      text: 'Лікування — {{grouped-split}}: split за полем, датою або географічним блоком, а не по плитках.',
    },
    {
      type: 'h2',
      id: 'iou',
      num: '03',
      text: 'IoU',
    },
    {
      type: 'p',
      text: '{{iou}} = площа перетину / площа об’єднання двох рамок. Передбачення «правильне», якщо IoU ≥ поріг: 0,5 для `mAP@0.5`.',
    },
    {
      type: 'h2',
      id: 'prf',
      num: '04',
      text: 'Precision, Recall, F1',
    },
    {
      type: 'ul',
      items: [
        '**{{precision}}** = {{tp-fp-fn|TP}} / ({{tp-fp-fn|TP}} + {{tp-fp-fn|FP}}) — частка правильних серед усіх детекцій.',
        '**{{recall}}** = {{tp-fp-fn|TP}} / ({{tp-fp-fn|TP}} + {{tp-fp-fn|FN}}) — частка знайдених серед усіх справжніх.',
        '**{{f1}}** = 2·{{precision|P}}·{{recall|R}} / ({{precision|P}} + {{recall|R}}) — гармонійне середнє.',
      ],
    },
    {
      type: 'p',
      text: 'Поріг {{confidence}} керує обміном: вище поріг → precision росте, recall падає. Це не «покращення», а зсув робочої точки.',
    },
    {
      type: 'h2',
      id: 'ap',
      num: '05',
      text: 'AP і mAP',
    },
    {
      type: 'ul',
      items: [
        '**{{ap}}** — площа під {{pr-curve}} для одного класу при зміні порогу.',
        '**mAP@0.5** — середнє AP при IoU 0,5.',
        '**mAP@[.5:.95]** — середнє AP по IoU від 0,5 до 0,95 кроком 0,05 (суворіша, стандарт COCO).',
      ],
    },
    {
      type: 'p',
      text: 'Різниця між ними — це суворість до точності локалізації. `mAP@[.5:.95]` карає за неточні рамки, а не лише за «є/нема».',
    },
    {
      type: 'h2',
      id: 'errors',
      num: '06',
      text: 'Аналіз помилок',
    },
    {
      type: 'p',
      text: 'Розкладіть {{tp-fp-fn}} на категорії: хибні на текстурах (кущі, тіні), пропуски дрібних вирв, дублі на межах тайлів, помилки класу чи розміру. Це дає план покращення, а не одне число.',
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
      title: 'Стрілець',
      text: '**Precision** — зі ста пострілів скільки влучили в мішень, а не в паркан. **Recall** — зі ста мішеней скільки він уразив, а не проґавив. Можна бути точним, але стріляти рідко, або стріляти по всьому полю. **mAP** — це оцінка всієї «кривої якості» стрільця, а не одного пострілу.',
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
          q: 'Чому випадковий split плиток із перекриттям 83 % дає завищений mAP?',
          a: 'Сусідні або дубльовані {{tile}} потрапляють і в train, і в valid/test — модель «бачила» майже те саме, метрика завищується ({{data-leakage}}).',
        },
        {
          q: 'Що таке IoU і який поріг у mAP@0.5?',
          a: 'Відношення площі перетину до площі об’єднання двох рамок; поріг 0,5.',
        },
        {
          q: 'Формула precision і recall?',
          a: '{{precision}} = TP/(TP+FP), {{recall}} = TP/(TP+FN).',
        },
        {
          q: 'Що показує mAP@[.5:.95] такого, чого не показує mAP@0.5?',
          a: 'Суворість до точності локалізації: він карає за неточні рамки, а не лише за «є/нема».',
        },
        {
          q: 'Як зміниться precision і recall, якщо підняти поріг confidence?',
          a: '{{precision}} зросте (менше хибних), {{recall}} впаде (більше пропусків).',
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
        'Lin et al. *Microsoft COCO*, 2014 — [arXiv:1405.0312](https://arxiv.org/abs/1405.0312), § evaluation.',
        'COCO detection eval — [cocodataset.org/#detection-eval](https://cocodataset.org/#detection-eval).',
        'Ultralytics Val mode — [docs.ultralytics.com](https://docs.ultralytics.com/modes/val/).',
        'Wilson E. B. *Probable Inference...* (довірчі інтервали), 1927 — для CI повноти.',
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
      text: '`work/02-validation/`: `data.yaml` з {{grouped-split}}, лог `val`, {{pr-curve}}, таблиця `conf | P | R | F1`, список категорій помилок. Це готовий блок «метрики й аналіз помилок» для розділу 2.',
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
      text: 'Отримати чесні `mAP`, `precision/recall/F1` за {{grouped-split}} і розкласти помилки за типами.',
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
        'Навчена модель (ваша `/15` або локальна з занять 1/3).',
        'Розмічені {{tile}} з відомими полями/датами (див. `manifest.csv`).',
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
      text: '1. Сформуйте grouped split',
    },
    {
      type: 'p',
      text: 'Тест = окремі поля або окрема дата, яких немає в train. Ніколи не діліть випадково {{tile}} з перекриттям.',
    },
    {
      type: 'h3',
      text: '2. Запишіть `data.yaml`',
    },
    {
      type: 'p',
      text: 'Пропишіть шляхи train/val/test. Перевірте, що жодне поле не зустрічається у двох наборах.',
    },
    {
      type: 'h3',
      text: '3. Проганяйте валідацію',
    },
    {
      type: 'code',
      lang: 'python',
      code: `from ultralytics import YOLO
m = YOLO("runs/detect/train/weights/best.pt")
r = m.val(data="data.yaml", imgsz=640, conf=0.001, iou=0.6)
print("mAP50", r.box.map50, "mAP", r.box.map, "P", r.box.mp, "R", r.box.mr)`,
    },
    {
      type: 'h3',
      text: '4. Побудуйте таблицю порогів',
    },
    {
      type: 'code',
      lang: 'python',
      code: `for c in [0.25, 0.35, 0.45, 0.60]:
    rr = m.val(data="data.yaml", conf=c)
    print(c, rr.box.mp, rr.box.mr,
          2*rr.box.mp*rr.box.mr/(rr.box.mp+rr.box.mr+1e-9))`,
    },
    {
      type: 'h3',
      text: '5. Розкладіть помилки',
    },
    {
      type: 'p',
      text: 'Вивантажте FP і FN та розсортуйте: тінь/кущ, дрібне, межа тайла, інше. Особливо важливі {{data-leakage}}-незалежні категорії — саме вони підуть у план покращення.',
    },
    {
      type: 'h3',
      text: '6. Відкрийте PR-криву',
    },
    {
      type: 'p',
      text: '{{pr-curve}} лежить у теці запуску `runs/.../`. За нею обґрунтуйте робочий поріг `conf` (у вас — 0,45) через P/R.',
    },
    {
      type: 'h2',
      id: 'task',
      num: '04',
      text: 'Завдання',
    },
    {
      type: 'p',
      text: 'Побудуйте таблицю `conf | P | R | F1` для 0,25 / 0,35 / 0,45 / 0,60 і зробіть висновок, який поріг оптимальний і чому.',
    },
    {
      type: 'checklist',
      items: [
        'Split grouped (по полях/датах), без перекриття між train і test.',
        'Отримано `mAP@0.5` і `mAP@[.5:.95]`.',
        'Таблиця `conf | P | R | F1`.',
        'Список категорій помилок із прикладами.',
        'Обрано робочий поріг `conf` з обґрунтуванням.',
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
      text: '`work/02-validation/`: `data.yaml`, лог валідації, {{pr-curve}}, таблиця порогів, перелік помилок, висновок.',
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
        'Пояснюєте, чому старий випадковий split завищував метрику.',
        'Можете захистити вибір порогу `conf` через P/R/F1.',
      ],
    },
  ],
}
