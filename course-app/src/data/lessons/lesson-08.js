import validation from './archive/validation-metrics.js'
import transfer from './archive/transfer-yolo.js'

const validationQuiz = validation.theory.find((block) => block.type === 'quiz')
const shooterIdea = validation.theory[18]

export default {
  number: '08',
  slug: 'yolo-finetune-validation',
  title: 'Fine-tuning YOLO і валідація без витоку',
  subtitle: 'Режими A/B/C, поріг на valid, звіт на test, розкид за seed і аналіз помилок',
  eyebrow: 'Заняття 08',
  time: '60 хв теорії · 120 хв практики',
  source: 'Beetroot Academy, заняття 8 · personal-course/02–03',
  tags: ['fine-tuning', 'mAP', 'grouped split'],
  result:
    'Шість локальних прогонів YOLO26-n на grouped split: порівняння режимів із розкидом за seed, поріг conf, обраний на valid, звіт на test і розклад помилок.',
  theory: [
    {
      type: 'h2',
      id: 'meta',
      text: 'Мета й зв’язок із дисертацією',
    },
    {
      type: 'p',
      text: 'Ваш шлях `/9 (YOLOv11) → /15 (YOLO26-n)` — це {{fine-tuning}} із попереднього {{checkpoint}}. Тепер його треба зробити локальним і **доказовим**: свої {{hyperparameters}}, свої криві, чесна валідація.',
    },
    {
      type: 'p',
      text: 'У занятті 07 ми зробили {{grouped-split}} датасету вирв без перекриттів між train, valid і test. Тут на ньому вчимо YOLO26-n і відповідаємо на три питання. Який режим навчання кращий? Який поріг {{confidence}} обрати? Що з цього можна чесно написати в статті?',
    },
    {
      type: 'callout',
      tone: 'goal',
      title: 'Результат заняття',
      text: 'Режими A/B/C на grouped split, `mAP@0.5`, `mAP@[.5:.95]`, `precision/recall/F1` на test із порогом, обраним на valid, розкид за {{seed}} і розклад помилок за розміром і серією.',
    },
    {
      type: 'h2',
      id: 'hyper',
      text: 'Гіперпараметри fine-tuning',
    },
    transfer.theory[16],
    {
      type: 'p',
      text: 'Мала {{learning-rate}} (`{{lr0}}=0.001`) при fine-tuning не дає великим крокам зруйнувати вже корисні ознаки {{pretrained}} {{backbone}}.',
    },
    {
      type: 'callout',
      tone: 'warn',
      title: 'Пастка: lr0 без optimizer нічого не змінює',
      text: 'За замовчуванням в Ultralytics `optimizer="auto"`. У цьому режимі `lr0` і `momentum` **ігноруються**: бібліотека сама бере {{adam}}W з lr ≈ 0,002 для одного класу. Тому `train(lr0=0.001)` без `optimizer="AdamW"` (або `"SGD"`) навчає з іншою швидкістю, ніж ви пишете в статті.',
    },
    {
      type: 'h3',
      text: 'Три режими',
    },
    {
      type: 'table',
      head: ['Режим', 'Старт', 'Що вчиться'],
      rows: [
        ['**A**', '`yolo26n.yaml`, випадкові ваги', 'усе з нуля'],
        ['**B**', 'COCO-ваги, `freeze=10`', 'лише {{neck}} + {{head}} ({{freeze}} backbone)'],
        ['**C**', 'COCO-ваги', 'уся мережа ({{fine-tuning}})'],
      ],
    },
    {
      type: 'h2',
      id: 'curves',
      text: 'Криві train/val',
    },
    transfer.theory[14],
    {
      type: 'p',
      text: 'На наших прогонах val-loss режиму C мінімальний на 13-й епосі, а найкращий mAP — на 41-й. Ultralytics 8.4 обирає `best.pt` **лише за mAP50-95**, не за {{loss}}. Для вирв це розумно: loss рахує всі рамки однаково, а mAP — те, що ми звітуємо.',
    },
    {
      type: 'p',
      text: 'За 10 епох до кінця train-loss різко падає. Це `close_mosaic=10`: вимикається mosaic-{{augmentation}}, а не «модель раптом навчилась».',
    },
    ...validation.theory.slice(7, 15),
    {
      type: 'h2',
      id: 'threshold',
      text: 'Поріг conf: обрати на valid, звітувати на test',
    },
    {
      type: 'p',
      text: 'mAP не залежить від порогу, а P/R/F1 залежать. Поріг — теж гіперпараметр: його обирають на valid, а на test лише застосовують. Інакше test перестає бути незалежним.',
    },
    {
      type: 'table',
      head: ['conf', 'P', 'R', 'F1', 'FP на 113 кадрів'],
      rows: [
        ['0,15', '0,542', '**0,809**', '0,649', '385'],
        ['0,25', '0,704', '0,683', '**0,693**', '162'],
        ['0,35', '0,826', '0,523', '0,641', '62'],
        ['0,45', '0,890', '0,346', '0,498', '24'],
      ],
    },
    {
      type: 'p',
      text: 'Це grouped valid, режим C. Робочий поріг 0,45 для **цієї** моделі пропускає дві з трьох вирв. Максимум F1 припадає на 0,25. Сценарій «recall ≥ 0,8» (пропуск дорожчий за хибну тривогу) потребує 0,15 і коштує 385 FP.',
    },
    {
      type: 'callout',
      tone: 'warn',
      title: 'Пастка: model.val(conf=c) у циклі',
      text: '`r.box.mp` і `r.box.mr` — це P і R у точці **максимального F1** на {{pr-curve}}, а не при заданому `conf`. Цикл `for c in …: m.val(conf=c)` дає таблицю, яка не описує жоден поріг. Таблицю порогів рахуйте самі: одне передбачення з `conf=0.001`, зіставлення з розміткою при {{iou}} ≥ 0,5, далі P/R/F1 для кожного порогу.',
    },
    {
      type: 'p',
      text: 'Найвища впевненість цієї моделі ≈ 0,7. Абсолютне значення conf між моделями й версіями не порівнюється, тож поріг переобирається для кожної нової моделі.',
    },
    {
      type: 'h2',
      id: 'seeds',
      text: 'Розкид за seed і порівняння режимів',
    },
    {
      type: 'table',
      head: ['Прогін', 'val mAP50', 'test mAP50', 'test mAP50-95', 'test F1'],
      rows: [
        ['A, з нуля', '0,592', '0,490', '0,189', '0,506'],
        ['B, freeze=10', '0,660', '0,661', '0,246', '0,618'],
        ['C, seed 0', '0,718', '0,665', '0,264', '0,619'],
        ['C, seed 1', '0,711', '0,615', '0,246', '0,597'],
        ['C, seed 2', '0,736', '0,597', '0,246', '0,607'],
        ['**C, 3 seed**', '**0,722 ± 0,013**', '**0,626 ± 0,035**', '', '**0,608 ± 0,011**'],
      ],
    },
    {
      type: 'ul',
      items: [
        '**A проти C** — реальна різниця: 0,490 проти 0,626 на test, а mAP50 ≥ 0,5 режим A досягає лише на 23-й епосі (C — на 5-й). COCO-ваги потрібні навіть для супутникових знімків.',
        '**B проти C** — на valid C кращий на 0,06, але на test B (0,661) лежить усередині розкиду C (0,597…0,665). З одного прогону «C кращий за B» не висновується.',
        '**Valid → test** — падіння ~0,1 mAP50: на valid обирали `best.pt` і поріг, а test має інший склад серій. У статтю йде test.',
      ],
    },
    {
      type: 'callout',
      tone: 'idea',
      title: 'Правило',
      text: 'Перш ніж писати «X кращий за Y на 0,02», повторіть X із 2–3 seed. Якщо різниця менша за розкид, це не результат.',
    },
    {
      type: 'h2',
      id: 'leakage',
      text: 'Ціна витоку: що показав експеримент',
    },
    {
      type: 'p',
      text: 'Ту саму модель C ми навчили на випадковому split Roboflow, де 13 із 113 valid-кадрів перекриваються з train. Потім обидві моделі перевірили на спільному чистому наборі — кадрах, яких не бачила жодна з них.',
    },
    {
      type: 'table',
      head: ['Модель / набір', 'Кадрів', 'mAP50', 'F1'],
      rows: [
        ['Roboflow-split: весь valid', '113', '0,681', '0,664'],
        ['Roboflow-split: 13 з витоком', '13', '0,588', '0,622'],
        ['Roboflow-split: 100 чистих', '100', '0,695', '0,670'],
        ['Roboflow-split: спільний чистий', '25', '0,671', '0,645'],
        ['grouped: спільний чистий', '25', '0,676', '0,664'],
      ],
    },
    {
      type: 'p',
      text: 'Чесний висновок: **на цьому датасеті витік не завищив mAP помітно.** Перекриті кадри виявились навіть складнішими, а на чистому наборі моделі однакові. Витік у 12 % кадрів тоне в шумі складу серій, а 25 кадрів замало, щоб розрізнити ±0,03.',
    },
    {
      type: 'p',
      text: '{{grouped-split}} від цього не стає зайвим. Це гарантія, а не поправка. Для плиток YES із перекриттям 83 % витік був би суттєвим, а без grouped split ви навіть не дізнаєтесь, чи він вплинув.',
    },
    {
      type: 'h2',
      id: 'errors',
      text: 'Аналіз помилок',
    },
    validation.theory[16],
    {
      type: 'table',
      head: ['', 'Усього', '< 8 px', '8–16 px', '16–32 px', '≥ 32 px', 'межа кадру', 'серія `location`'],
      rows: [
        ['FN', '159', '39', '85', '17', '18', '9', '117'],
        ['FP', '135', '35', '40', '17', '43', '9', '70'],
      ],
    },
    {
      type: 'ul',
      items: [
        '78 % пропусків — вирви менші за 16 px на вході мережі, 74 % — серія `location` (кадри 4225×2509, стиснуті до 640). Це {{small-objects}}: лікують {{tiling}}, {{sahi}} або більшим {{imgsz}}, а не іншою архітектурою.',
        'Більшість найвпевненіших FP — темні округлі плями, схожі на справжні вирви. Це кандидати в пропущену {{annotation}}: спершу перевірте мітку, потім лікуйте модель.',
        'На межі кадру — лише 9 FN і 9 FP: дублі на стиках тайлів тут не головна проблема.',
      ],
    },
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
      items: [
        ...validationQuiz.items,
        {
          q: 'Ви передали `lr0=0.001` у `model.train()` і не вказали `optimizer`. З якою lr навчалась модель?',
          a: 'Не з 0,001: при `optimizer="auto"` Ultralytics ігнорує `lr0` і сам обирає AdamW з lr ≈ 0,002. Щоб `lr0` працював, задайте `optimizer` явно.',
        },
        {
          q: 'Чому поріг conf обирають на valid, а не на test?',
          a: 'Поріг — гіперпараметр. Якщо обрати його на test, test стає частиною налаштування, і звіт на ньому оптимістичний.',
        },
        {
          q: 'B дав test mAP50 0,661, C — 0,665. Чи можна написати, що C кращий?',
          a: 'Ні: розкид C між трьома seed — 0,597…0,665, і B лежить усередині. Різниця менша за шум.',
        },
        {
          q: 'Три чверті пропусків — вирви менші за 16 px на вході мережі. Що робити?',
          a: 'Збільшувати ефективний розмір об’єкта: тайлінг або SAHI, більший `imgsz`. Інша модель на тих самих 640 px проблему не прибере.',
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
      text: '`work/08-finetune/`: ноутбук із заповненими `TODO`, `out/*_metrics.csv` і `*_thresholds.csv`, криві A/B/C, таблиця режимів із розкидом за seed, таблиця категорій помилок і висновок для розділу 2.',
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
      text: 'Дотренувати YOLO26-n на {{grouped-split}} у трьох режимах, обрати поріг на valid, отримати чесні `mAP` і `precision/recall/F1` на test, оцінити розкид за {{seed}} і розкласти помилки.',
    },
    {
      type: 'h2',
      id: 'prep',
      text: 'Передумови',
    },
    {
      type: 'ul',
      items: [
        'Grouped split із заняття 07: `work/07-data/data/grouped/data.yaml` і `out/manifest_split.csv`.',
        'Робоча тека `work/08-finetune/`: `train.py`, `evaluate.py`, `lesson-08-starter.ipynb`.',
        'PyTorch із CUDA + {{ultralytics}}. На RTX 4060 Laptop один прогін (50 епох) триває 7–27 хв, на CPU — ~8 год. Без GPU зменште `--epochs` або візьміть Colab.',
      ],
    },
    {
      type: 'h2',
      id: 'steps',
      text: 'Покроково',
    },
    {
      type: 'h3',
      text: '1. Навчіть три режими',
    },
    {
      type: 'code',
      lang: 'powershell',
      code: `cd work/08-finetune
python train.py --mode C --data grouped --seed 0
python train.py --mode B --data grouped --seed 0
python train.py --mode A --data grouped --seed 0`,
    },
    {
      type: 'p',
      text: 'Усередині — звичайний `YOLO.train`, але з явним оптимізатором і абсолютним шляхом до `runs`:',
    },
    {
      type: 'code',
      lang: 'python',
      code: `model.train(data=data, epochs=50, imgsz=640, batch=16,
            optimizer="AdamW", lr0=0.001,   # без optimizer lr0 ігнорується
            seed=seed, deterministic=True, workers=2,
            project=str(HERE / "runs"), name=f"{data}_{mode}_s{seed}")`,
    },
    {
      type: 'p',
      text: 'Не запускайте оцінку на тій самій GPU паралельно з навчанням: у нас це обірвало прогін помилкою cuDNN.',
    },
    {
      type: 'h3',
      text: '2. Порівняйте криві',
    },
    {
      type: 'p',
      text: 'Ноутбук, розділ 2: train/val box-{{loss}}, val mAP50 і recall для A/B/C на одному графіку. Знайдіть епоху мінімуму val-loss і епоху `best.pt`, а також «сходинку» `close_mosaic`.',
    },
    {
      type: 'h3',
      text: '3. Оберіть поріг на valid',
    },
    {
      type: 'code',
      lang: 'powershell',
      code: `python evaluate.py --selftest
python evaluate.py --weights runs/grouped_C_s0/weights/best.pt --split val`,
    },
    {
      type: 'p',
      text: '`evaluate.py` рахує mAP через `model.val` і будує власну таблицю `conf | P | R | F1` (`out/<run>_val_thresholds.csv`). Без `--conf` обирає поріг із найкращим F1. Для сценарію «recall ≥ 0,8» оберіть поріг з таблиці вручну.',
    },
    {
      type: 'h3',
      text: '4. Звіт на test із тим самим порогом',
    },
    {
      type: 'code',
      lang: 'powershell',
      code: `python evaluate.py --weights runs/grouped_C_s0/weights/best.pt --split test --conf 0.25`,
    },
    {
      type: 'p',
      text: 'Очікуйте падіння відносно valid: у нас 0,718 → 0,665 mAP50 і F1 0,693 → 0,619. Саме test-числа йдуть у статтю.',
    },
    {
      type: 'h3',
      text: '5. Розкид за seed',
    },
    {
      type: 'code',
      lang: 'powershell',
      code: `python train.py --mode C --data grouped --seed 1
python train.py --mode C --data grouped --seed 2`,
    },
    {
      type: 'p',
      text: 'Ноутбук, розділ 5, зводить A/B/C і три seed C у таблицю «середнє ± std». Порівняйте різницю між режимами з розкидом.',
    },
    {
      type: 'h3',
      text: '6. Ціна витоку',
    },
    {
      type: 'code',
      lang: 'powershell',
      code: `python train.py --mode C --data rf --seed 0`,
    },
    {
      type: 'p',
      text: 'Ноутбук, розділ 6, будує три підмножини: 13 valid-кадрів із витоком, 100 чистих і спільний чистий набір. Останній — це кадри test, чиї групи перекриттів не потрапляли в train жодного split. Порівняйте valid-mAP із mAP на чистому наборі для обох моделей.',
    },
    {
      type: 'h3',
      text: '7. Аналіз помилок',
    },
    {
      type: 'p',
      text: '`evaluate.py` вивантажує FP і FN при робочому порозі (`out/<run>_test_errors.csv`) з ефективним розміром рамки в px на вході мережі й ознакою «на межі кадру». Ноутбук розкладає їх за розміром, межею й серією і показує галереї найвпевненіших FP та найдрібніших FN. Заповніть таблицю категорій: тінь/кущ, дрібне, межа кадру, нерозмічена справжня вирва, інше.',
    },
    {
      type: 'h2',
      id: 'checklist',
      text: 'Чекліст',
    },
    {
      type: 'checklist',
      items: [
        'Навчено режими A/B/C на grouped split з явним `optimizer`.',
        'Побудовано криві, знайдено епоху мінімуму val-loss і епоху `best.pt`.',
        'Поріг `conf` обрано на valid за F1 і для сценарію recall ≥ 0,8.',
        'Звіт на test із тим самим порогом: mAP50, mAP50-95, P, R, F1.',
        'Розкид C за 3 seed порівняно з різницею між режимами.',
        'Порахована ціна витоку на спільному чистому наборі.',
        'FP/FN розкладено на категорії, найвпевненіші FP перевірено очима.',
      ],
    },
    {
      type: 'h2',
      id: 'deliver',
      text: 'Що здати',
    },
    {
      type: 'p',
      text: '`work/08-finetune/`: ноутбук, `out/*_metrics.csv`, `*_thresholds.csv`, `*_errors.csv`, графіки `out/0*.png`, таблиця режимів і seed, таблиця категорій помилок і висновок для розділу 2.',
    },
    {
      type: 'h2',
      id: 'success',
      text: 'Критерії успіху',
    },
    {
      type: 'ul',
      items: [
        'Пояснюєте, чому малий lr при fine-tune і чому `lr0` без `optimizer` не працює.',
        'Захищаєте вибір порогу таблицею P/R/F1 на valid, а звітуєте на test.',
        'Не робите висновків із різниці, меншої за розкид між seed.',
        'Розумієте, чому {{grouped-split}} потрібен, навіть коли витік не завищив {{map}}.',
      ],
    },
  ],
}
