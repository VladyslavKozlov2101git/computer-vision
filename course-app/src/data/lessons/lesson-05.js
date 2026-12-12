export default {
  number: '05',
  slug: 'yolo-detection',
  title: 'Детекція об’єктів з YOLO',
  subtitle: 'Рамки, confidence, IoU і перший запуск YOLO26 на ваших плитках',
  eyebrow: 'Заняття 05',
  time: '50 хв теорії · 90 хв практики',
  source: 'Beetroot Academy, заняття 5 · technologies/10-yolo26.md',
  tags: ['YOLO', 'detection', 'confidence'],
  result:
    'Детектор YOLO26, що працює на зображеннях і відео, з візуалізацією рамок і поясненням confidence/IoU.',
  theory: [
    {
      type: 'h2',
      id: 'meta',
      text: 'Мета й зв’язок із дисертацією',
    },
    {
      type: 'p',
      text: 'Класифікатор із заняття 4 відповідає на питання «чи є вирва на плитці?». Але вам потрібно знати **де** вона й **скільки** їх. Це задача {{detection}}: рамка + клас + {{confidence}}.',
    },
    {
      type: 'p',
      text: 'YOLO — найпоширеніший одностадійний детектор. У вашій роботі це YOLOv11 і YOLO26-n; тут ми розберемо базові поняття й запустимо готову модель до власного fine-tuning.',
    },
    {
      type: 'callout',
      tone: 'goal',
      title: 'Результат заняття',
      text: 'YOLO26 працює на зображеннях і відео: ви бачите {{bbox}}, {{confidence}} і розумієте, як {{iou}} перетворює передбачення на метрику.',
    },
    {
      type: 'h2',
      id: 'detection',
      text: 'Що таке детекція',
    },
    {
      type: 'p',
      text: '{{detection}} передбачає для кожного об’єкта {{bbox}} (x, y, w, h), клас і {{confidence}}. На відміну від {{classification}}, це не одне число на плитку, а список об’єктів.',
    },
    {
      type: 'ul',
      items: [
        '**{{bbox}}** — прямокутник навколо об’єкта.',
        '**{{confidence}}** — наскільки модель впевнена, що тут є об’єкт.',
        '**{{iou}}** — наскільки передбачена рамка збігається з істинною.',
        '**{{nms}}** — прибирає дублі рамок навколо одного об’єкта.',
      ],
    },
    {
      type: 'h2',
      id: 'grid',
      text: 'Сітка й anchor-free',
    },
    {
      type: 'p',
      text: 'Ранні YOLO ділили зображення на {{grid}} й передбачали об’єкт у кожній комірці. Сучасні моделі частіше {{anchor-free}}: передбачають центр і розміри рамки напряму, без набору наперед заданих якорів.',
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'Один прохід',
      text: 'YOLO робить передбачення за один forward pass, тому швидкий. Двостадійні детектори спершу пропонують регіони, потім їх класифікують — точніше, але повільніше.',
    },
    {
      type: 'h2',
      id: 'confidence',
      text: 'Confidence та IoU',
    },
    {
      type: 'p',
      text: 'Поріг {{confidence}} вирішує, які детекції лишити. Високий поріг прибирає хибні, але може пропустити слабкі вирви; низький — навпаки. Тому в занятті 8 ми будемо будувати таблицю `conf | P | R | F1`.',
    },
    {
      type: 'p',
      text: '{{iou}} використовується і для {{nms}}, і для оцінки якості рамки. `IoU ≥ 0,5` — типовий поріг «рамка правильна».',
    },
    {
      type: 'h2',
      id: 'sizes',
      text: 'YOLO26 і розміри n / s / m',
    },
    {
      type: 'p',
      text: '{{yolo}} має сімейство розмірів: nano, small, medium. Більша модель зазвичай точніша, але повільніша й важча. Для БпЛА критичні {{latency}} і розмір, тому nano — природний старт.',
    },
    {
      type: 'ul',
      items: [
        '`yolo26n.pt` — найшвидша, для edge й швидких експериментів.',
        '`yolo26s.pt` — компроміс.',
        '`yolo26m.pt` — точніша, але дорожча.',
        '`imgsz=640` — типовий розмір входу; більший допомагає дрібним об’єктам, але сповільнює.',
      ],
    },
    {
      type: 'h2',
      id: 'yolo-world',
      text: 'YOLO-World і open-vocabulary',
    },
    {
      type: 'p',
      text: '{{yolo-world}} — {{open-vocabulary}} детектор: ви задаєте текстовий запит, і модель шукає об’єкти без донавчання. Для нових класів це швидкий спосіб перевірити гіпотезу, але якість на вузькому домені поступається fine-tuning.',
    },
    {
      type: 'h2',
      id: 'video',
      text: 'Детекція на відео',
    },
    {
      type: 'p',
      text: '{{video-inference}} — це той самий predict на кожному кадрі. Для підрахунку об’єктів на відео потрібен {{tracking}}, який зіставляє рамки між кадрами; про це в занятті 9.',
    },
    {
      type: 'h2',
      id: 'plain',
      text: 'На пальцях',
    },
    {
      type: 'callout',
      tone: 'idea',
      title: 'Класифікатор vs детектор',
      text: 'Класифікатор — це охоронець, який каже «на фото є вирва». Детектор — це картограф, який обводить кожну вирву рамкою й каже, де вона. {{confidence}} — наскільки картограф упевнений, а {{iou}} — наскільки його рамка збігається з реальною.',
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
          q: 'Чим детекція відрізняється від класифікації?',
          a: '{{classification}} дає клас на все зображення, {{detection}} — список {{bbox}} з класами й {{confidence}}.',
        },
        {
          q: 'Що таке IoU?',
          a: 'Площа перетину двох рамок, поділена на площу об’єднання. Використовується для {{nms}} і метрик.',
        },
        {
          q: 'Як поріг confidence впливає на precision і recall?',
          a: 'Вищий поріг → менше хибних ({{precision}} росте), але більше пропусків ({{recall}} падає).',
        },
        {
          q: 'Навіщо існують розміри n / s / m?',
          a: 'Компроміс між {{latency}}, розміром і точністю: nano для edge, medium для точності.',
        },
        {
          q: 'Коли YOLO-World корисний?',
          a: 'Коли треба швидко перевірити новий клас текстовим запитом без розмітки й {{fine-tuning}}; для продакшену на вузькому домені краще донавчити YOLO.',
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
        'Ultralytics YOLO26 — [docs.ultralytics.com](https://docs.ultralytics.com/models/yolo26/).',
        'Ultralytics Predict — [docs.ultralytics.com](https://docs.ultralytics.com/modes/predict/).',
        'YOLO-World — [docs.ultralytics.com](https://docs.ultralytics.com/models/yolo-world/).',
        'Beetroot Academy, заняття 5 «Детекція об’єктів з YOLO».',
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
      text: '`work/05-yolo/`: скрипт predict для зображення й відео, кілька overlay з {{bbox}}, порівняння n/s/m за кількістю детекцій і часом, спроба {{yolo-world|YOLO-World}} на запиті «crater».',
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
      text: 'Запустити готовий {{yolo|YOLO}} на ваших знімках, побачити {{bbox}} й {{confidence}}, порівняти розміри моделей і спробувати текстовий запит.',
    },
    {
      type: 'p',
      text: 'Predict — це {{inference}}: модель застосовує вже навчені ваги до нового зображення й нічого не оновлює. Тому на результат впливають `conf`, `imgsz` і сама модель, але не градієнти.',
    },
    {
      type: 'h2',
      id: 'prep',
      text: 'Передумови',
    },
    {
      type: 'ul',
      items: [
        '`pip install ultralytics`.',
        'Стартовий ноутбук — `work/05-yolo/lesson-05-starter.ipynb`: у теці вже є 5 crater + 3 background, `data/clip.mp4` і скрипти `predict.py` / `make_clip.py`.',
        'Ваги `yolo26n/s/m` і `yolov8s-worldv2` завантажуються автоматично при першому запуску.',
        'GPU бажано, але на CPU інференс кількох плиток займає секунди.',
      ],
    },
    {
      type: 'h2',
      id: 'steps',
      text: 'Покроково',
    },
    {
      type: 'h3',
      text: '1. Predict на одній плитці',
    },
    {
      type: 'code',
      lang: 'python',
      code: `from ultralytics import YOLO
m = YOLO("yolo26n.pt")
r = m("tile.png", conf=0.25)
print(r[0].boxes.xyxy, r[0].boxes.conf)
r[0].save("overlay.jpg")`,
    },
    {
      type: 'h3',
      text: '2. Порівняйте n / s / m',
    },
    {
      type: 'code',
      lang: 'python',
      code: `for w in ["yolo26n.pt", "yolo26s.pt", "yolo26m.pt"]:
    m = YOLO(w)
    r = m("tile.png", conf=0.25)
    print(w, "objects", len(r[0].boxes), "speed", r[0].speed)`,
    },
    {
      type: 'p',
      text: 'Запишіть кількість детекцій і `speed` (preprocess/inference/postprocess, мс). Це перший {{latency}} без бенчмарку; детальніше — у занятті 6.',
    },
    {
      type: 'h3',
      text: '3. Детекція на відео',
    },
    {
      type: 'code',
      lang: 'python',
      code: `m = YOLO("yolo26n.pt")
m.predict(source="clip.mp4", save=True, conf=0.25)`,
    },
    {
      type: 'h3',
      text: '4. YOLO-World за текстовим запитом',
    },
    {
      type: 'code',
      lang: 'python',
      code: `m = YOLO("yolov8s-worldv2.pt")
m.set_classes(["crater", "bomb crater"])
r = m("tile.png", conf=0.15)
r[0].save("world.jpg")`,
    },
    {
      type: 'p',
      text: 'Порівняйте, наскільки текстовий запит «crater» ловить ваші вирви. Це {{open-vocabulary}} без жодної розмітки, але не замінює {{fine-tuning}} на вашому домені.',
    },
    {
      type: 'h3',
      text: '5. Порівняйте з донавченим детектором',
    },
    {
      type: 'p',
      text: 'У `work/05-yolo/crater_exp.pt` лежить готовий YOLO-детектор вирв (клас `Kupiansk_Craters`). Проженіть його на тих самих плитках — він справді малює {{bbox}}, але на тінях можливі хибні спрацювання.',
    },
    {
      type: 'code',
      lang: 'python',
      code: `from ultralytics import YOLO

m = YOLO("crater_exp.pt")
r = m("data/images/crater_01.png", conf=0.25, imgsz=1024)
print(r[0].boxes.xyxy, r[0].boxes.conf)
r[0].save("overlay_crater_exp.jpg")`,
    },
    {
      type: 'p',
      text: 'Порівняйте кількість детекцій на crater- і background-плитках. Це вже не zero-shot: модель навчена на вашому домені, але її precision/recall треба міряти на валідації, а не на 8 плитках.',
    },
    {
      type: 'h3',
      text: '6. Порахуйте вручну',
    },
    {
      type: 'p',
      text: 'Візьміть 3–5 вікон по 170×170 м, вручну порахуйте вирви й порівняйте з кількістю детекцій. Це перша оцінка {{recall}} і {{precision}} до повної валідації.',
    },
    {
      type: 'table',
      head: ['Модель', 'Детекцій', 'Вручну', 'Recall', 'Час, мс'],
      rows: [
        ['yolo26n', '', '', '', ''],
        ['yolo26s', '', '', '', ''],
        ['yolo26m', '', '', '', ''],
        ['YOLO-World', '', '', '', ''],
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
        'Predict на плитці працює, overlay збережено.',
        'Порівняно n/s/m за детекціями й часом.',
        'Запущено predict на відео.',
        'Спробувано YOLO-World із текстовим запитом.',
        'Запущено `crater_exp.pt` і збережено overlay з рамками.',
        'Пораховано вручну на 3–5 вікнах.',
        'Заповнено таблицю.',
      ],
    },
    {
      type: 'h2',
      id: 'deliver',
      text: 'Що здати',
    },
    {
      type: 'p',
      text: '`work/05-yolo/`: скрипт, overlay-зображення й відео, таблиця порівняння, короткий висновок про те, чи готова модель до ваших вирв.',
    },
    {
      type: 'h2',
      id: 'success',
      text: 'Критерії успіху',
    },
    {
      type: 'ul',
      items: [
        'Пояснюєте {{bbox}}, {{confidence}} і {{iou}} без підказки.',
        'Розумієте, чому поріг confidence — це компроміс, а не «що більше, то краще».',
        'Знаєте, коли {{yolo-world}} корисний, а коли потрібен fine-tuning.',
      ],
    },
  ],
}
