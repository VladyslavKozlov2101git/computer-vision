export default {
  number: '09',
  slug: 'segmentation-tracking',
  title: 'Сегментація та трекінг',
  subtitle: 'YOLO26-seg, SAM для точної площі + ByteTrack/BoT-SORT для відео',
  eyebrow: 'Заняття 09',
  time: '60 хв теорії · 120 хв практики',
  source: 'Beetroot Academy, заняття 9 · personal-course/06',
  tags: ['segmentation', 'SAM', 'tracking'],
  result:
    'Маски вирв через YOLO → SAM, таблиця «площа bbox×0,51² vs маска», обсяг-індекс і порівняння ByteTrack / BoT-SORT із підрахунком перетинів лінії.',
  theory: [
    {
      type: 'h2',
      id: 'meta',
      text: 'Мета й зв’язок із дисертацією',
    },
    {
      type: 'p',
      text: 'Зараз площу зони бомбтурбації ви отримуєте з рамки: `діаметр = bbox × 0,51`. Це наближення. {{segmentation}} дає {{mask}} плями напряму, тобто точнішу площу й обсяг, і дозволяє порівняти два методи як перевірку похибки.',
    },
    {
      type: 'p',
      text: 'Друга частина заняття — {{tracking}}: зіставлення об’єктів між кадрами й підрахунок {{line-crossing}}. Для знімків різних дат це допомагає порівнювати зміни, для відео — рахувати потік. Але трекер не рятує від поганого детектора: спершу маска, потім стабільний `id`.',
    },
    {
      type: 'callout',
      tone: 'goal',
      title: 'Результат заняття',
      text: '{{mask}} зони бомбтурбації для тестових плиток + таблиця «bbox × 0,51² vs маска» + обсяг-індекс + трекер ByteTrack/BoT-SORT із підрахунком перетинів на відео.',
    },
    {
      type: 'h2',
      id: 'types',
      text: 'Семантична vs інстанційна сегментація',
    },
    {
      type: 'ul',
      items: [
        '**{{semantic-segmentation}}** — кожен піксель має клас (усі вирви — один клас, без розрізнення окремих об’єктів).',
        '**{{instance-segmentation}}** — кожен об’єкт окремо (вирва №1, №2, …), зі своєю маскою. Саме це дає `YOLO26-seg`.',
        'У нас клас один, але для площі кожної вирви й підрахунку об’єктів потрібна саме {{instance-segmentation}}: маска №1 не зливається з маскою №2.',
      ],
    },
    {
      type: 'h2',
      id: 'mask',
      text: 'Маска як булевий масив',
    },
    {
      type: 'p',
      text: '{{mask}} — це `H×W` масив `True/False` (або `H×W×N` для N об’єктів). Площа = `mask.sum() × (м/пкс)²`, тобто через {{gsd}}. Накладання й перетин масок — булеві операції (`&`, `|`), а не множення координат.',
    },
    {
      type: 'code',
      lang: 'python',
      code: `import numpy as np
# masks: bool (N, H, W), gsd — метри на піксель
areas_m2 = masks.sum(axis=(1, 2)) * gsd ** 2
iou = (masks[0] & masks[1]).sum() / (masks[0] | masks[1]).sum()`,
    },
    {
      type: 'p',
      text: 'Важлива відмінність від {{bbox}}: рамка завжди прямокутна, тож її площа включає фон у кутах. Для нерівної або витягнутої плями частка плями в рамці різна — саме тому фіксований коефіцієнт `0,51²` не може бути універсальним.',
    },
    {
      type: 'h2',
      id: 'sam',
      text: 'SAM (Segment Anything)',
    },
    {
      type: 'p',
      text: '{{sam|SAM}} — {{foundation-model}}: за {{prompt}} (точка, рамка, маска) повертає точну {{mask}} об’єкта, zero-shot. Він не дає класу — лише межу. Тому практичний гібрид: **YOLO локалізує → SAM уточнює маску**.',
    },
    {
      type: 'code',
      lang: 'python',
      code: `from ultralytics import YOLO, SAM

yolo = YOLO("runs/grouped_C_s0/weights/best.pt")
sam = SAM("mobile_sam.pt")
r = yolo("tile.jpg", conf=0.25)[0]
boxes = r.boxes.xyxy.cpu().numpy()
s = sam("tile.jpg", bboxes=boxes.tolist())[0]
masks = s.masks.data.cpu().numpy()   # (N, H, W), bool`,
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'mobile_sam.pt і швидкість',
      text: 'У референсному прогоні використано `mobile_sam.pt` (≈39 МБ) — він швидший за `sam_b.pt` і на плитках 640×640 дає маски за ~1.5 с/плитку на RTX 4060. Для дрібних вирв на великих кадрах SAM може бути нестабільним: перевіряйте маски очима.',
    },
    {
      type: 'h2',
      id: 'yolo-seg',
      text: 'YOLO26-seg vs гібрид YOLO → SAM',
    },
    {
      type: 'ul',
      items: [
        '**`YOLO26-seg`** — швидко, класи + маски в одній мережі, придатне для продакшн-пайплайну. Але його треба вчити на **масках/полігонах**, а в нашому датасеті зараз лише прямокутні рамки.',
        '**SAM** — дуже точні межі zero-shot, але важкий і не дає класу; добре для уточнення та напівавтоматичної розмітки.',
        '**`YOLO → SAM`** — компроміс для старту: детектор із заняття 08 дає рамки, SAM перетворює їх у маски. Потім ці маски можна перевірити й використати як старт для розмітки полігонів.',
      ],
    },
    {
      type: 'p',
      text: 'Готовий COCO-детектор чи COCO-сегментатор **не знає класу «вирва»** — це вже показував детектор у занятті 05. Тому для сегментації вирв потрібні або свої маски й донавчання `YOLO26-seg`, або гібрид із {{sam}}.',
    },
    {
      type: 'h2',
      id: 'area-volume',
      text: 'Площа й обсяг: що показав реальний прогін',
    },
    {
      type: 'p',
      text: 'У `work/09-segmentation/segment_area.py` детектор `grouped_C_s0` (conf 0.25) знайшов **247 рамок** на 15 плитках серії `tiles_yes` (640×640, GSD 0.17 м/пкс; 365 розмічених рамок — плитки train, тож це не оцінка детектора, а вибірка геометрії). Для кожної рамки SAM повернув маску.',
    },
    {
      type: 'table',
      head: ['Метрика', 'Значення'],
      rows: [
        ['Площа маски / площа bbox', '0.558 у середньому (медіана 0.538; 0.32–1.01 на об’єкт)'],
        ['Площа маски / (`bbox_area × 0,51²`)', '**2.143** (медіана 2.067; p10–p90 1.52–2.79)'],
        ['Сумарна площа за bbox-формулою', '1 607.5 м²'],
        ['Сумарна площа за маскою SAM', '3 445.5 м²'],
        ['Індекс обсягу V∝A^1.5 (маска / bbox)', '**3.205**'],
      ],
    },
    {
      type: 'p',
      text: 'Тобто формула `bbox × 0,51²` закладає ~26 % площі рамки, тоді як маска SAM займає ~56 % площі bbox — на цих плитках формула **недооцінює** площу приблизно удвічі. Для обсягу за припущення «конус тієї самої форми, висота ∝ діаметру» (`V∝A^1.5`) різниця ще більша — ×3.2.',
    },
    {
      type: 'callout',
      tone: 'warn',
      title: 'Не робіть із цього новий абсолютний обсяг',
      text: 'Механічне масштабування 1 046 м³ на ×3.205 дає ≈3 353 м³, але це **ілюстрація чутливості**, а не перерахунок дисертації: інша вибірка вирв, GSD 0.17 умовний, рамки — детектор, а маска SAM — не ручна істина. Абсолютний обсяг потребує профілю глибини й перевірених масок.',
    },
    {
      type: 'code',
      lang: 'powershell',
      code: `cd work/09-segmentation
python segment_area.py --series tiles_yes --limit 15`,
    },
    {
      type: 'h2',
      id: 'tracking',
      text: 'Трекінг: що це',
    },
    {
      type: 'p',
      text: '{{tracking}} — це зіставлення об’єктів між кадрами. Детектор дає {{bbox}} на кожному кадрі, а трекер присвоює стабільний `id` і веде об’єкт далі. Без трекера ви бачите лише набір рамок у кожному кадрі й не знаєте, що це та сама вирва.',
    },
    {
      type: 'ul',
      items: [
        '**{{bytetrack}}** — швидкий і простий трекер: використовує впевнені й слабкі детекції, щоб не губити об’єкти. Добре працює на щільних сценах, коли камера статична.',
        '**{{botsort}}** — додає global motion compensation (GMC) і зовнішній вигляд об’єкта, стійкіший до руху камери й перекриттів.',
        '{{ultralytics}} інтегрує трекінг у `model.track()` із конфігами `bytetrack.yaml` / `botsort.yaml`.',
      ],
    },
    {
      type: 'code',
      lang: 'python',
      code: `from ultralytics import YOLO

m = YOLO("runs/grouped_C_s0/weights/best.pt")
for r in m.track(source="panning_tile.mp4", tracker="botsort.yaml",
                 stream=True, persist=True, conf=0.25):
    if r.boxes.id is None:
        continue
    ids = r.boxes.id.int().tolist()
    boxes = r.boxes.xyxy.cpu().numpy()`,
    },
    {
      type: 'h2',
      id: 'line-crossing',
      text: 'Підрахунок перетину лінії',
    },
    {
      type: 'p',
      text: '{{line-crossing}} — практичний спосіб рахувати об’єкти на відео: коли центр рамки з `id` перетинає задану лінію, лічильник збільшується **один раз на id**. Для ваших знімків різних дат трекінг радше допомагає зіставляти зміни, ніж рахувати потік; для відео з БпЛА — це прямий підрахунок.',
    },
    {
      type: 'code',
      lang: 'python',
      code: `line_y = 320
count, prev_y, crossed = 0, {}, set()
for r in m.track(source="panning_tile.mp4", tracker="botsort.yaml",
                 stream=True, persist=True):
    if r.boxes.id is None:
        continue
    for box, tid in zip(r.boxes.xyxy.cpu().numpy(), r.boxes.id.int().tolist()):
        cy = (box[1] + box[3]) / 2
        if tid not in crossed and tid in prev_y and prev_y[tid] > line_y >= cy:
            crossed.add(tid)   # рух знизу вгору
            count += 1
        prev_y[tid] = cy
print("crossed:", count)`,
    },
    {
      type: 'p',
      text: 'Ключове — не рахувати той самий `id` двічі й не губити його при короткому перекритті. Тому {{bytetrack}} і {{botsort}} тримають історію руху й `track_buffer`. Але якщо трекер втратив об’єкт і створив новий `id`, лічильник може порахувати двічі або не порахувати зовсім.',
    },
    {
      type: 'h2',
      id: 'video-results',
      text: 'Що показало відео: ByteTrack vs BoT-SORT',
    },
    {
      type: 'p',
      text: '`work/09-segmentation/track.py` прогнано на двох відео: `clip.mp4` із заняття 05 (48 кадрів, плитки з легким zoom) і синтетичному `panning_tile.mp4` (161 кадр: реальна плитка `tiles_yes` із 29 розміченими вирвами рівно їде знизу вгору зі швидкістю 8 px/кадр, лінія `y=320`; детектор дає до ~20 передбачень на кадр).',
    },
    {
      type: 'table',
      head: ['Кліп', 'Трекер', 'Кадрів', 'Детекцій', 'З id', 'Унікальних id', 'Перетинів', 'Медіана треку'],
      rows: [
        ['`clip.mp4`', 'ByteTrack', '48', '90', '68', '17', '—', '5.0'],
        ['`clip.mp4`', 'BoT-SORT', '48', '90', '68', '17', '—', '5.0'],
        ['`panning_tile.mp4`', 'ByteTrack', '161', '247', '161', '5', '**2**', '2.0'],
        ['`panning_tile.mp4`', 'BoT-SORT', '161', '1 023', '1 018', '17', '**15**', '75.0'],
      ],
    },
    {
      type: 'ul',
      items: [
        '**Статичний кліп:** обидва трекери однакові — 17 id, медіана 5 кадрів. 22 детекції без `id` — короткоживучі або на межах зміни плиток: трекер не встиг їх підтвердити.',
        '**Панорама:** BoT-SORT має GMC (`sparseOptFlow`) і компенсує рух камери/плитки, тому веде 17 id із медіаною 75 кадрів. ByteTrack GMC не має: при зсуві 8 px/кадр маленькі вирви погано перекриваються між кадрами, більшість треків губиться — лише 5 id і 2 перетини.',
        '**Навіть BoT-SORT дав 15 перетинів із 17 id, а не 29 розмічених вирв:** частина вирв не детектується стабільно, частина треків коротка/обірвана. Лічильник — наближення, яке звіряють із відео.',
      ],
    },
    {
      type: 'callout',
      tone: 'idea',
      title: 'Правило',
      text: 'Для статичної камери ByteTrack часто достатньо. Для рухомої камери, панорами чи БпЛА вмикайте {{botsort}} з GMC — або перевіряйте, чи не сипляться `id` на кожному кадрі.',
    },
    {
      type: 'h2',
      id: 'plain',
      text: 'На пальцях',
    },
    {
      type: 'callout',
      tone: 'idea',
      title: 'Прямокутник vs олівець, а трекер — це нитка',
      text: 'Рамка — це коли ви обвели пляму **прямокутником** і кажете «десь тут». {{mask}} — коли обвели **олівцем по контуру**: площа чесніша, бо не включає фон у кутах. SAM — дуже акуратний олівець, якому треба підказати рамкою, *де* обводити. А {{tracking}} — це нитка, що з’єднує той самий об’єкт між кадрами: якщо нитка рветься (рух камери без GMC), ви бачите «новий» об’єкт і лічильник бреше.',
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
          q: 'Чим інстанційна сегментація відрізняється від семантичної?',
          a: '{{semantic-segmentation}} мітить класи пікселів, {{instance-segmentation}} розрізняє окремі об’єкти й дає кожному свою маску.',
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
          a: 'YOLO швидко знаходить об’єкти, SAM точно обводить — разом швидко й точно, і не треба спершу мати розмітку масок.',
        },
        {
          q: 'Чому на панорамному кліпі ByteTrack дав 5 id і 2 перетини, а BoT-SORT — 17 id і 15 перетинів?',
          a: 'BoT-SORT має global motion compensation і компенсує рух камери; ByteTrack без GMC втрачає дрібні вирви при зсуві 8 px/кадр.',
        },
        {
          q: 'Чому навіть 15 перетинів BoT-SORT — не «істина» для 29 розмічених вирв?',
          a: 'Не всі вирви стабільно детектуються, треки можуть обриватися/з’являтися з новим `id`; лічильник треба звіряти з відео й налаштуваннями трекера.',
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
        'Ultralytics SAM — [docs.ultralytics.com/models/sam/](https://docs.ultralytics.com/models/sam/).',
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
      text: '`work/09-segmentation/`: `out/area_summary.csv` і `area_objects.csv`, маски `out/masks/*.npz`, `out/03_masks_overlay.png`, `out/tracking_summary.csv`, відео `out/tracking_pan_bot.mp4` і висновок: чому маска точніша за формулу та коли потрібен GMC/BoT-SORT.',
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
      text: 'Отримати {{mask}} зони бомбтурбації через `YOLO → SAM`, порівняти площу/обсяг із `bbox × 0,51²` і навчитися рахувати перетини лінії трекером на відео.',
    },
    {
      type: 'h2',
      id: 'prep',
      text: 'Передумови',
    },
    {
      type: 'ul',
      items: [
        'Модель із заняття 08: `work/08-finetune/runs/grouped_C_s0/weights/best.pt`.',
        '`ultralytics` + `lap` (для трекінгу) + `mobile_sam.pt` (завантажиться сам, ≈39 МБ).',
        '`work/09-segmentation/`: `segment_area.py`, `make_crossing_clip.py`, `track.py`, `lesson-09-starter.ipynb`.',
        'Робоча тека `work/09-segmentation/`; дані — `work/07-data/data/grouped` і `work/05-yolo/data/clip.mp4`.',
      ],
    },
    {
      type: 'h2',
      id: 'steps',
      text: 'Покроково',
    },
    {
      type: 'h3',
      text: '1. Отримайте маски: YOLO → SAM',
    },
    {
      type: 'code',
      lang: 'powershell',
      code: `cd work/09-segmentation
python segment_area.py --series tiles_yes --limit 15`,
    },
    {
      type: 'p',
      text: '`segment_area.py` бере детектор заняття 08, для кожної рамки передає її як `bboxes=` у ` mobile_sam.pt`, рахує площу маски й площу `bbox_area × 0.51²`, зберігає маски (`out/masks/*.npz`), таблиці й overlay. Варіант A — `--backend yolo-seg --seg-weights ...` — підтримується для fine-tuned `YOLO26-seg`, але в датасеті зараз лише bbox-розмітка.',
    },
    {
      type: 'code',
      lang: 'python',
      code: `from ultralytics import YOLO, SAM
yolo = YOLO("../08-finetune/runs/grouped_C_s0/weights/best.pt")
sam = SAM("mobile_sam.pt")
r = yolo("tile.jpg", conf=0.25)[0]
s = sam("tile.jpg", bboxes=r.boxes.xyxy.cpu().numpy().tolist())[0]
masks = s.masks.data.cpu().numpy()   # bool (N, H, W)
area_mask_m2 = masks.sum(axis=(1, 2)) * 0.17 ** 2`,
    },
    {
      type: 'h3',
      text: '2. Порахуйте площу й обсяг-індекс',
    },
    {
      type: 'p',
      text: 'Порівняйте `area_mask` і `bbox_area × 0.51²` на тих самих об’єктах. У нашому прогоні (247 вирв на 15 плитках `tiles_yes`) медіана відношення `маска / bbox×0,51²` = **2.07**, сумарна площа 1 607.5 → 3 445.5 м², індекс `V∝A^1.5` = **3.205**. Перевірте очима `out/03_masks_overlay.png`: маска справді обводить пляму, а не всю рамку?',
    },
    {
      type: 'h3',
      text: '3. Згенеруйте кліп для перетину лінії',
    },
    {
      type: 'code',
      lang: 'powershell',
      code: `python make_crossing_clip.py
# data/panning_tile.mp4: 161 кадр, плитка їде знизу вгору 8 px/кадр, лінія y=320`,
    },
    {
      type: 'h3',
      text: '4. Запустіть обидва трекери',
    },
    {
      type: 'code',
      lang: 'powershell',
      code: `python track.py --selftest
python track.py --source ../05-yolo/data/clip.mp4 --tracker bytetrack.yaml --name clip_byte
python track.py --source ../05-yolo/data/clip.mp4 --tracker botsort.yaml --name clip_bot
python track.py --source data/panning_tile.mp4 --tracker bytetrack.yaml --line-y 320 --name pan_byte --save-video
python track.py --source data/panning_tile.mp4 --tracker botsort.yaml --line-y 320 --name pan_bot --save-video`,
    },
    {
      type: 'p',
      text: 'Кожен запуск пише `out/track_<name>.csv`, `out/crossings_<name>.csv` і оновлює `out/tracking_summary.csv`. Відео з рамками, `id` і лінією — `out/tracking_pan_<tracker>.mp4`.',
    },
    {
      type: 'h3',
      text: '5. Порівняйте результати',
    },
    {
      type: 'table',
      head: ['Кліп', 'Трекер', 'Унікальних id', 'Перетинів', 'Медіана треку'],
      rows: [
        ['`clip.mp4`', 'ByteTrack', '17', '—', '5.0'],
        ['`clip.mp4`', 'BoT-SORT', '17', '—', '5.0'],
        ['`panning_tile.mp4`', 'ByteTrack', '5', '2', '2.0'],
        ['`panning_tile.mp4`', 'BoT-SORT', '17', '15', '75.0'],
      ],
    },
    {
      type: 'p',
      text: 'У ноутбуку, розділ 2, зведіть ці числа на одному графіку й поясніть різницю через GMC. Зверніть увагу: на `panning_tile.mp4` детектор без трекера дає ~1 251 детекцію за 119 активних кадрів, а ByteTrack віддає лише 247 — більшість треків не виживає без компенсації руху.',
    },
    {
      type: 'h3',
      text: '6. Обмеження й наступний крок',
    },
    {
      type: 'p',
      text: '`tiles_yes` — train-плитки, тож площа порівнюється на вибірці, а не є оцінкою точності; GSD 0.17 умовний; маска SAM не ручна істина. Щоб зробити результат для дисертації: розмітьте 20–30 плиток **масками** (не bbox), донавчіть `YOLO26-seg` і порівняйте його маски з SAM на тих самих об’єктах.',
    },
    {
      type: 'h2',
      id: 'checklist',
      text: 'Чекліст',
    },
    {
      type: 'checklist',
      items: [
        'Маски отримано (`out/masks/*.npz`, `out/03_masks_overlay.png`).',
        'Таблиця «площа bbox × 0,51² vs маска» заповнена (`out/area_summary.csv`).',
        'Порахований обсяг-індекс `V∝A^1.5` і обмеження пояснені.',
        'Трекер ByteTrack і BoT-SORT запущено на статичному й панорамному відео.',
        'Пораховано перетини лінії й перевірено, що `id` не дублюються.',
        'Пояснено різницю ByteTrack vs BoT-SORT через GMC.',
      ],
    },
    {
      type: 'h2',
      id: 'deliver',
      text: 'Що здати',
    },
    {
      type: 'p',
      text: '`work/09-segmentation/`: `out/area_summary.csv`, `out/area_objects.csv`, маски `out/masks/`, `out/03_masks_overlay.png`, `out/tracking_summary.csv`, `out/tracking_pan_bot.mp4` і короткий висновок.',
    },
    {
      type: 'h2',
      id: 'success',
      text: 'Критерії успіху',
    },
    {
      type: 'ul',
      items: [
        'Розумієте, чому {{mask}} точніша за прямокутник, і можете пояснити роль {{gsd}}.',
        'Пояснюєте, коли потрібен гібрид `YOLO → SAM`, а коли — fine-tuned `YOLO26-seg`.',
        'Розумієте, навіщо трекеру стабільний `id` і як рух камери ламає {{bytetrack}} без GMC.',
        'Не видаєте 15 перетинів за «істину» й перевіряєте лічильник із відео.',
      ],
    },
  ],
}
