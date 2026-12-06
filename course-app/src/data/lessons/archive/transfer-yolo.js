export default {
  number: '03',
  slug: 'transfer-learning-finetune',
  title: 'Transfer learning і локальний fine-tuning',
  subtitle: 'Від /9 → /15 до відтворюваного навчання з власними гіперпараметрами',
  eyebrow: 'Заняття 03',
  time: '45 хв теорії · 120 хв практики',
  source: 'personal-course/03-transfer-learning-finetune',
  tags: ['fine-tuning', 'domain gap', 'YOLO'],
  result:
    'Локально дотренована модель на ваших плитках, криві train/val і порівняння з /15.',
  theory: [
    {
      type: 'h2',
      id: 'meta',
      num: '01',
      text: 'Мета й зв’язок із дисертацією',
    },
    {
      type: 'p',
      text: 'Ваш шлях `/9 (YOLOv11) → /15 (YOLO26-n)` — це класичний {{fine-tuning}} із previous {{checkpoint}}.',
    },
    {
      type: 'p',
      text: 'Заняття переводить цей досвід у локальний, відтворюваний процес: ви самі керуєте {{hyperparameters}}, бачите криві й можете повторити запуск.',
    },
    {
      type: 'callout',
      tone: 'goal',
      title: 'Результат заняття',
      text: 'Локально дотренована модель на ваших плитках + криві `train/val` + порівняння з `/15`.',
    },
    {
      type: 'h2',
      id: 'transfer',
      num: '02',
      text: 'Transfer learning',
    },
    {
      type: 'p',
      text: 'Модель, навчена на великому наборі (ImageNet/COCO), уже вміє бачити краї, текстури, форми. Це {{transfer-learning}}: ми переносимо ці ознаки й доучуємо під свою задачу.',
    },
    {
      type: 'p',
      text: 'Стартова точка — {{pretrained}} ваги. Для YOLO це `yolo26n.pt`; для вашої роботи — {{checkpoint}} `/15`, якщо він доступний.',
    },
    {
      type: 'h2',
      id: 'strategies',
      num: '03',
      text: 'Стратегії навчання',
    },
    {
      type: 'ul',
      items: [
        '**{{feature-extraction}} / freeze** — {{backbone}} заморожений, тренується лише {{head}}. Швидко, добре при малих даних.',
        '**{{fine-tuning}} / unfreeze** — розморожуємо частину або весь {{backbone}} з малим {{learning-rate}}. Точніше, але ризик {{overfitting}}.',
      ],
    },
    {
      type: 'p',
      text: 'У {{ultralytics}} це задається через `freeze=10` для режиму B, або повним {{fine-tuning}} для режиму C.',
    },
    {
      type: 'h2',
      id: 'domain',
      num: '04',
      text: 'Доменний розрив',
    },
    {
      type: 'p',
      text: 'Модель навчалася на ортофотопланах, а на вхід приходить мозаїка Esri з JPEG-артефактами — звідси {{domain-gap}} і падіння {{recall}} до ~25 % у `/9`.',
    },
    {
      type: 'p',
      text: 'Лікування: донавчання на {{tile}} саме цільового сенсора + контроль препроцесингу (розтяг контрасту).',
    },
    {
      type: 'h2',
      id: 'curves',
      num: '05',
      text: 'Перенавчання і криві',
    },
    {
      type: 'ul',
      items: [
        '`train loss ↓`, `val loss ↑` → {{overfitting}}.',
        'Обидва високі → {{underfitting}} (мало епох або місткості).',
        'Стрибок val → перевірте {{grouped-split}}, {{augmentation}}, {{data-leakage}}.',
      ],
    },
    {
      type: 'h2',
      id: 'hyper',
      num: '06',
      text: 'Гіперпараметри',
    },
    {
      type: 'p',
      text: '`epochs`, `imgsz`, `batch`, `lr0`, `weight_decay`, {{augmentation}} (flip, rotate, brightness, noise). Для вирв обертання безпечне — у плями немає виділеного напрямку.',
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
      title: 'Лікар-рентгенолог',
      text: 'Досвідчений лікар уже вміє читати знімки. Його не вчать з нуля — показують нові знімки конкретного апарата й кажуть: «ось тут тіні виглядають інакше». Це {{fine-tuning}}. Заморозити {{backbone}} — «не чіпати базові знання, лише навчити розрізняти нове». Розморозити — «дозволити переглянути й базові звички», що точніше, але небезпечніше.',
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
          q: 'Чому при fine-tuning беруть малий `lr`?',
          a: 'Щоб не зруйнувати вже навчені корисні ознаки великим кроком.',
        },
        {
          q: 'Що дає заморожування backbone?',
          a: 'Швидке навчання {{head}} на малих даних і менший ризик {{overfitting}}.',
        },
        {
          q: 'Як за кривими відрізнити overfitting від underfitting?',
          a: '{{overfitting}}: train ↓, val ↑ або розрив росте. {{underfitting}}: обидві криві високі й не падають.',
        },
        {
          q: 'Чому в дисертації повнота впала до ~25 % при перенесенні на мозаїку?',
          a: '{{domain-gap}}: навчання на ортофотопланах, а інференс — на мозаїці Esri з JPEG-артефактами, які розтяг ще підсилює.',
        },
        {
          q: 'Які аугментації безпечні для вирв і чому?',
          a: 'Повороти, віддзеркалення, яскравість, шум: вирва не має виділеного напрямку, тому це не створює неправдивих міток.',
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
        'Ultralytics Train mode — [docs.ultralytics.com](https://docs.ultralytics.com/modes/train/).',
        'PyTorch transfer learning tutorial — [pytorch.org/tutorials](https://pytorch.org/tutorials/beginner/transfer_learning_tutorial.html).',
        'Redmon et al. *YOLO*, 2016 — [arXiv:1506.02640](https://arxiv.org/abs/1506.02640).',
        'Ваші `Тези/14.05.2026/Інноваційний моніторинг.md` і `Плитки для донавчання/README.md` — як кейс доменного розриву.',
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
      text: '`work/03-finetune/`: скрипт навчання, `results.csv`, криві `train/val`, таблиця порівняння режимів і з `/15`, висновок про {{domain-gap}}.',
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
      text: 'Повторити шлях `/9 → /15`, але локально й відтворювано: свої {{hyperparameters}}, свої криві, свій {{checkpoint}}.',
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
        'PyTorch + {{ultralytics}}, GPU (Colab або локально).',
        '{{dataset}} у YOLO-форматі + `data.yaml` (з {{grouped-split}}).',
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
      text: '1. Завантажте базові ваги й запустіть навчання',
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
      text: 'Візьміть `runs/craters/local-ft/results.csv` і побудуйте `train/val` {{loss}}. Шукайте розрив, а не лише фінальне число.',
    },
    {
      type: 'h3',
      text: '3. Три експерименти',
    },
    {
      type: 'ul',
      items: [
        '**A** — з нуля (без {{pretrained}}).',
        '**B** — {{freeze}} {{backbone}} (`freeze=10`).',
        '**C** — {{fine-tuning}} усього {{backbone}}.',
      ],
    },
    {
      type: 'p',
      text: 'Порівняйте `val mAP` і швидкість збіжності A/B/C.',
    },
    {
      type: 'h3',
      text: '4. Перевірте аугментацію',
    },
    {
      type: 'p',
      text: 'Запустіть з {{augmentation}} і без неї. Зафіксуйте {{seed}}, щоб різниця була від аугментації, а не від випадковості.',
    },
    {
      type: 'h3',
      text: '5. Порівняйте з /15',
    },
    {
      type: 'p',
      text: 'На тих самих відкладених {{tile}} порахуйте {{recall}} і хибні спрацювання для локальної моделі та `/15`. Це контрольний дослід: чи справді локальний {{fine-tuning}} закриває {{domain-gap}} краще за hosted?',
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
        'Локальне навчання завершилось, є `best.pt`.',
        'Побудовані криві `train/val` loss.',
        'Виконано 3 режими (A/B/C) і їх порівняно.',
        'Перевірено ефект аугментації.',
        'Порівняння з `/15` у таблиці.',
        'Зафіксовано `seed` і `requirements`.',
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
      text: '`work/03-finetune/`: скрипт, `results.csv`, криві, таблиця режимів, порівняння з `/15`, висновок про {{domain-gap}}.',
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
        'Розумієте, чому малий lr при fine-tune.',
        'Можете пояснити {{domain-gap}} і як локальне донавчання його зменшує.',
      ],
    },
  ],
}
