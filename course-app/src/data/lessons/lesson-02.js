export default {
  number: '02',
  slug: 'edges-contours',
  title: 'Краї, морфологія та контури',
  subtitle: 'Sobel, Canny, erode/dilate і підрахунок плям до нейромереж',
  eyebrow: 'Заняття 02',
  time: '50 хв теорії · 90 хв практики',
  source: 'Beetroot Academy, заняття 2 · personal-course/02',
  tags: ['Sobel', 'Canny', 'contours'],
  result:
    'Робочий класичний пайплайн «фільтр → краї → морфологія → контури → bbox» і підрахунок плям на плитці.',
  theory: [
    {
      type: 'h2',
      id: 'meta',
      text: 'Навіщо це заняття',
    },
    {
      type: 'p',
      text: 'Вирва на знімку — це світла пляма з темнішим або світлішим контуром. Класичний CV уміє знаходити такі межі без навчання: {{edge}} → {{morphology}} → {{contour}}.',
    },
    {
      type: 'p',
      text: 'Це не замінює YOLO, але дає розуміння, що таке межа, площа й {{bbox}}, і допомагає чистіше розмічати маски та аналізувати помилки.',
    },
    {
      type: 'callout',
      tone: 'goal',
      title: 'Результат заняття',
      text: 'Пайплайн {{edge}} → {{morphology}} → {{contour}} → {{bbox}} і таблиця підрахунку плям на crater/background плитках.',
    },
    {
      type: 'h2',
      id: 'edges',
      text: 'Градієнти й краї',
    },
    {
      type: 'p',
      text: '{{edge}} — це місце, де яскравість різко змінюється. {{sobel}} оцінює похідну по горизонталі й вертикалі; разом вони дають величину градієнта.',
    },
    {
      type: 'ul',
      items: [
        'Горизонтальний Sobel реагує на вертикальні межі.',
        'Вертикальний Sobel реагує на горизонтальні межі.',
        'Величина градієнта = `sqrt(gx² + gy²)`; вона показує силу краю.',
      ],
    },
    {
      type: 'h2',
      id: 'canny',
      text: 'Детектор Canny',
    },
    {
      type: 'p',
      text: '{{canny}} — багатокроковий детектор: розмиття, градієнти, придушення не-максимумів, подвійний поріг і з’єднання слабких країв із сильними. Тому він дає тонші й чистіші межі, ніж сирий Sobel.',
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'Два пороги',
      text: 'Нижній поріг прибирає шум, верхній лишає впевнені краї. Слабкий край виживає, лише якщо з’єднаний із сильним. Для вирв це добре працює на контрастних кільцях.',
    },
    {
      type: 'table',
      head: ['', 'Sobel', 'Canny'],
      rows: [
        ['Що це', 'одна згортка: похідна яскравості', 'конвеєр із кількох кроків (Sobel всередині)'],
        ['Вихід', 'карта сили краю (числа, `float`)', 'бінарна маска країв (0 / 255)'],
        ['Товщина лінії', 'товста, кілька пікселів', 'тонка, 1 піксель (NMS)'],
        ['Поріг', 'потрібно ставити окремо', 'два пороги: low / high (гістерезис)'],
        ['Розмиття', 'не робить, шум підсилює', 'розмиває на вході'],
        ['Розриви', 'краї часто перервані', 'слабкі краї з’єднуються з сильними'],
        ['Напрям краю', 'дає (`Gx`, `Gy`)', 'використовує всередині, назовні не віддає'],
        ['Коли брати', 'потрібна «сила» краю, швидка оцінка', 'потрібні чисті контури для `findContours`'],
      ],
    },
    {
      type: 'h2',
      id: 'morphology',
      text: 'Морфологія',
    },
    {
      type: 'p',
      text: '{{morphology}} працює з бінарною маскою: {{erosion}} звужує білі області, {{dilation}} розширює. Комбінації: opening (erosion → dilation) прибирає дрібний шум, closing (dilation → erosion) закриває дірки.',
    },
    {
      type: 'code',
      lang: 'python',
      code: `import cv2, numpy as np
kernel = np.ones((3,3), np.uint8)
eroded  = cv2.erode(mask, kernel, iterations=1)
dilated = cv2.dilate(mask, kernel, iterations=1)
opened  = cv2.morphologyEx(mask, cv2.MORPH_OPEN, kernel)
closed  = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, kernel)`,
    },
    {
      type: 'h2',
      id: 'contours',
      text: 'Контури й рамки',
    },
    {
      type: 'p',
      text: '{{contour}} — замкнена межа білої області. `cv2.findContours` повертає контури, для кожного можна порахувати площу, периметр і побудувати {{bbox}}. Так класичний CV рахує об’єкти.',
    },
    {
      type: 'p',
      text: '{{connected-components}} — альтернативний спосіб: кожній зв’язаній білій області дається номер. Це зручно для простого {{object-counting}} без контурів.',
    },
    {
      type: 'code',
      lang: 'python',
      code: `contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
boxes = []
for c in contours:
    area = cv2.contourArea(c)
    if area < 20:
        continue
    x, y, w, h = cv2.boundingRect(c)
    boxes.append((x, y, w, h, area))
print("objects:", len(boxes))`,
    },
    {
      type: 'h2',
      id: 'plain',
      text: 'На пальцях',
    },
    {
      type: 'callout',
      tone: 'idea',
      title: 'Олівець, гумка й лінійка',
      text: '{{edge}} — це лінія, де світле зустрічає темне. {{morphology}} — гумка, що стирає дрібні піщинки, і маркер, що товщить лінію. {{contour}} — олівець, що обводить пляму, а {{bbox}} — лінійка, що ставить навколо неї прямокутник.',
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
          q: 'Що показує Sobel?',
          a: 'Локальну похідну яскравості: силу й напрям {{edge}}. Горизонтальний і вертикальний Sobel разом дають величину градієнта.',
        },
        {
          q: 'Чому Canny дає чистіші краї, ніж сирий Sobel?',
          a: 'Він додає розмиття, non-max suppression і подвійний поріг, тому лишає тонкі впевнені межі.',
        },
        {
          q: 'Що робить opening?',
          a: 'Erosion, потім dilation: прибирає дрібний шум і дрібні білі плями, зберігаючи більші об’єкти.',
        },
        {
          q: 'Як з контуру отримати bbox?',
          a: '`cv2.boundingRect(contour)` повертає `x, y, w, h` — прямокутник навколо контуру.',
        },
        {
          q: 'Чому класичний пайплайн не замінює детектор?',
          a: 'Він чутливий до освітлення, тіней і текстур; на складних сценах дає багато false positive. Нейромережа вчиться на прикладах і узагальнює краще.',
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
        'OpenCV — Canny, morphology, contours: [docs.opencv.org](https://docs.opencv.org/).',
        'Beetroot Academy, Computer Vision, заняття 2 «Краї, морфологія, контури».',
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
      text: '`work/02-contours/`: скрипт-лічильник плям, overlay із {{bbox}}, таблиця `tile | count | FP-нотатка` для crater/background.',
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
      text: 'Зібрати класичний пайплайн підрахунку плям: {{grayscale}} → {{gaussian-blur}} → {{canny}} → {{morphology}} → {{contour}} → {{bbox}}.',
    },
    {
      type: 'h2',
      id: 'prep',
      text: 'Передумови',
    },
    {
      type: 'ul',
      items: [
        '`opencv-python`, `numpy`, `matplotlib`.',
        '5–10 {{tile}} з вирвами й 5 фонових плиток (кущі, тіні, дахи).',
      ],
    },
    {
      type: 'h2',
      id: 'steps',
      text: 'Покроково',
    },
    {
      type: 'h3',
      text: '1. Підготуйте зображення',
    },
    {
      type: 'code',
      lang: 'python',
      code: `import cv2, numpy as np
gray = cv2.imread("tile.png", cv2.IMREAD_GRAYSCALE)
gray = cv2.GaussianBlur(gray, (5,5), 0)
print(gray.shape, gray.dtype)`,
    },
    {
      type: 'h3',
      text: '2. Знайдіть краї',
    },
    {
      type: 'code',
      lang: 'python',
      code: `edges = cv2.Canny(gray, 60, 150)
cv2.imwrite("edges.png", edges)`,
    },
    {
      type: 'h3',
      text: '3. Почистіть морфологією',
    },
    {
      type: 'code',
      lang: 'python',
      code: `k = np.ones((3,3), np.uint8)
clean = cv2.morphologyEx(edges, cv2.MORPH_CLOSE, k, iterations=2)
clean = cv2.morphologyEx(clean, cv2.MORPH_OPEN, k, iterations=1)`,
    },
    {
      type: 'h3',
      text: '4. Знайдіть контури й рамки',
    },
    {
      type: 'code',
      lang: 'python',
      code: `contours, _ = cv2.findContours(clean, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
vis = cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)
count = 0
for c in contours:
    area = cv2.contourArea(c)
    if area < 20:
        continue
    x, y, w, h = cv2.boundingRect(c)
    if w < 3 or h < 3:
        continue
    count += 1
    cv2.rectangle(vis, (x,y), (x+w,y+h), (0,255,0), 1)
print("count", count)
cv2.imwrite("overlay.png", vis)`,
    },
    {
      type: 'h3',
      text: '5. Порахуйте на crater і background',
    },
    {
      type: 'p',
      text: 'Порівняйте `count` для кількох плиток. На фоні тіні й кущі дадуть хибні плями — це ваш перший {{tp-fp-fn|FP}}-аналіз. Запишіть, які текстури найчастіше обманюють пайплайн.',
    },
    {
      type: 'h3',
      text: '6. Зробіть висновок',
    },
    {
      type: 'p',
      text: 'Порівняйте класичний пайплайн із ручним підрахунком. Скільки вирв він знаходить? Скільки хибних на фоні? Це baseline, з яким потім порівняєте YOLO.',
    },
    {
      type: 'h2',
      id: 'checklist',
      text: 'Чекліст',
    },
    {
      type: 'checklist',
      items: [
        'Canny запущено на кількох плитках.',
        'Морфологічне очищення застосовано.',
        'Контури й bbox намальовані.',
        'Підрахунок зроблено для crater і background.',
        'Зафіксовано типи хибних спрацювань.',
        'Є висновок про обмеження класичного CV.',
      ],
    },
    {
      type: 'h2',
      id: 'deliver',
      text: 'Що здати',
    },
    {
      type: 'p',
      text: '`work/02-contours/`: скрипт, overlay, таблиця підрахунків і короткий висновок, чому це лише baseline.',
    },
    {
      type: 'h2',
      id: 'success',
      text: 'Критерії успіху',
    },
    {
      type: 'ul',
      items: [
        'Пояснюєте різницю між {{sobel}} і {{canny}}.',
        'Розумієте, коли {{erosion}} корисна, а коли шкодить.',
        'Можете з контуру отримати {{bbox}} і площу.',
        'Бачите, чому класичний пайплайн поступається детектору на складних текстурах.',
      ],
    },
  ],
}
