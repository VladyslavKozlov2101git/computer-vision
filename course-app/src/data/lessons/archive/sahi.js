export default {
  number: '04',
  slug: 'small-objects-sahi',
  title: 'Дрібні об’єкти: тайлінг і SAHI',
  subtitle: 'Повнота 65–82 % і мінімальна вирва 3,74 м — як витягнути дрібні плями',
  eyebrow: 'Заняття 04',
  time: '40 хв теорії · 90 хв практики',
  source: 'personal-course/04-small-objects-sahi',
  tags: ['SAHI', 'tiling', 'small objects'],
  result:
    'Виміряне порівняння «SAHI vs ваш тайлінг vs просто більший imgsz» за recall і латентністю.',
  theory: [
    {
      type: 'h2',
      id: 'meta',
      num: '01',
      text: 'Мета й зв’язок із дисертацією',
    },
    {
      type: 'p',
      text: 'Ваші вирви — {{small-objects}}: найменша знайдена 3,74 м, {{recall}} 65–82 %, а дрібніші за межу виявлення губляться.',
    },
    {
      type: 'p',
      text: 'Ви вже зробили власний {{tiling}} (640×640, {{overlap}} 96). Заняття систематизує це й дає {{sahi|SAHI}} як готовий інструмент із чесним порівнянням.',
    },
    {
      type: 'callout',
      tone: 'goal',
      title: 'Результат заняття',
      text: 'Виміряне порівняння «{{sahi|SAHI}} vs ваш {{tiling}} vs просто більший `imgsz`» за {{recall}} і {{latency}}.',
    },
    {
      type: 'h2',
      id: 'why',
      num: '02',
      text: 'Чому дрібні об’єкти важкі',
    },
    {
      type: 'p',
      text: 'Мережа зменшує зображення на кілька порядків (stride). Дрібна пляма перетворюється на 1–2 пікселі у глибоких шарах і «зникає».',
    },
    {
      type: 'p',
      text: 'Зменшення великого кадру до 1500 пкс (як у вашому оригінальному скрипті) давало 2,8 м/пкс — вирви зникали. {{gsd}} зростає, і детектор фізично не бачить пляму.',
    },
    {
      type: 'h2',
      id: 'tiling',
      num: '03',
      text: 'Тайлінг (slicing)',
    },
    {
      type: 'p',
      text: 'Ріжемо великий растр на {{tile}} у **нативній роздільності**, проганяємо детектор по кожній, потім **зливаємо** результати. Об’єкт на межі ловиться {{overlap}}.',
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'Ключова умова',
      text: 'Тайлити треба нативний растр, а не вже зменшений кадр. Інакше {{tiling}} не повертає роздільність, а лише ділить втрачену інформацію.',
    },
    {
      type: 'h2',
      id: 'sahi',
      num: '04',
      text: 'SAHI',
    },
    {
      type: 'p',
      text: '**Slicing Aided Hyper Inference** — бібліотека, що автоматизує: нарізання з {{overlap}}, {{inference}} по тайлах, опційний повний прохід, злиття через {{nms}}. Працює поверх будь-якого детектора (YOLO, RT-DETR).',
    },
    {
      type: 'h2',
      id: 'cost',
      num: '05',
      text: 'Ціна',
    },
    {
      type: 'p',
      text: 'Більше тайлів → більше обчислень і {{latency}}. `overlap` завеликий → дублі й повільність. Потрібен баланс і склейка дублів (через {{nms}}).',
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
      title: 'Лупа й карта',
      text: 'Ви читаєте дрібний текст на великій карті. Якщо відійти, щоб уся карта влізла в поле зору, літери зникають. Тому берете **лупу й читаєте по квадратах**, а потім склеюєте прочитане. `overlap` — це коли сусідні квадрати трохи перекриваються, щоб слово на межі не загубилося. SAHI — та сама лупа, тільки автоматизована.',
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
          q: 'Чому зменшення всього растра до 1500 пкс вбиває дрібні вирви?',
          a: 'Знижується роздільність: {{gsd}} зростає, дрібна пляма стає кілька пікселів і не розпізнається.',
        },
        {
          q: 'Навіщо `overlap` між тайлами?',
          a: 'Щоб об’єкт на межі двох тайлів потрапив повністю хоча б в один.',
        },
        {
          q: 'Що робить SAHI поверх детектора?',
          a: 'Автоматизує нарізання, {{inference}} по тайлах і злиття результатів (з {{nms}}).',
        },
        {
          q: 'Яка ціна тайлінгу?',
          a: 'Більша {{latency}} й обчислення, а також ризик дублів на межах.',
        },
        {
          q: 'Коли краще просто збільшити `imgsz`, а не тайлити?',
          a: 'Коли об’єкти не надто дрібні й збільшення роздільності входу дає достатній приріст за меншу ціну. Перевіряти емпірично.',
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
        'Akyon et al. *SAHI*, 2022 — [arXiv:2202.06934](https://arxiv.org/abs/2202.06934).',
        'SAHI repo — [github.com/obss/sahi](https://github.com/obss/sahi).',
        'Ultralytics Predict — [docs.ultralytics.com](https://docs.ultralytics.com/modes/predict/).',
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
      text: '`work/04-sahi/`: таблиця порівняння методів на одному полігоні, конфіг {{sahi|SAHI}}, висновок про доцільність.',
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
      text: 'Чесно порівняти три підходи на одному полігоні: ваш {{tiling}}, {{sahi|SAHI}}, просто більший `imgsz`.',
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
        '`pip install sahi ultralytics`.',
        '`VHR_28.07.2025_полігон.tif` і полігон `дослідний-полігон.geojson`.',
        'Навчена модель із заняття 3.',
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
      text: '1. Прогін SAHI',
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
res = get_sliced_prediction("VHR_28.07.2025_полігон.tif", det,
    slice_height=640, slice_width=640,
    overlap_height_ratio=0.15, overlap_width_ratio=0.15)
print(len(res.object_prediction_list))`,
    },
    {
      type: 'h3',
      text: '2. Прогін вашим тайлінгом',
    },
    {
      type: 'p',
      text: 'Запустіть `detect_craters_tiled.py` як є — це базова лінія.',
    },
    {
      type: 'h3',
      text: '3. Прогін без тайлінгу',
    },
    {
      type: 'p',
      text: '`m.predict(..., imgsz=1280)` — іноді більшого входу достатньо, і тоді тайлінг не потрібен.',
    },
    {
      type: 'h3',
      text: '4. Порахуйте повноту',
    },
    {
      type: 'p',
      text: 'Візьміть 3–5 вікон по 170×170 м, вручну порахуйте вирви й порахуйте {{recall}} кожного методу.',
    },
    {
      type: 'h3',
      text: '5. Порахуйте хибні',
    },
    {
      type: 'p',
      text: 'Сума детекцій на `craters-NO_surface` — це {{tp-fp-fn|TP/FP/FN}} для оцінки хибних спрацювань.',
    },
    {
      type: 'h3',
      text: '6. Заповніть таблицю',
    },
    {
      type: 'table',
      head: ['Метод', 'recall', 'FP', 'Час на полігон'],
      rows: [
        ['ручний тайлінг', '', '', ''],
        ['SAHI', '', '', ''],
        ['imgsz=1280', '', '', ''],
      ],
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
        'SAHI запущено на полігоні.',
        'Пораховано повноту на ручних вікнах.',
        'Пораховано хибні на негативах.',
        'Заміряно час кожного методу.',
        'Заповнено таблицю й зроблено висновок.',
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
      text: '`work/04-sahi/`: конфіг {{sahi|SAHI}}, скрипт/команди, таблиця порівняння, висновок «що брати в продакшн».',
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
        'Розумієте ціну тайлінгу ({{latency}} vs {{recall}}).',
        'Можете обґрунтувати вибір методу числами, а не відчуттям.',
      ],
    },
  ],
}
