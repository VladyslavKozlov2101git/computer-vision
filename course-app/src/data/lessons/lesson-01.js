export default {
  number: '01',
  slug: 'images-filtering',
  title: 'Зображення та фільтрація: що бачить комп’ютер',
  subtitle: 'Від пікселя до згортки: як знімок стає числами, а числа — фільтрами',
  eyebrow: 'Заняття 01',
  time: '50 хв теорії · 90 хв практики',
  source: 'Beetroot Academy, заняття 1 · personal-course/01',
  tags: ['NumPy', 'OpenCV', 'filters'],
  result:
    'Ноутбук із ручною згорткою, фільтрами й порогуванням на ваших плитках + порівняння розтягу контрасту p2–p98 vs p10–p90.',
  theory: [
    {
      type: 'h2',
      id: 'meta',
      text: 'Навіщо це заняття',
    },
    {
      type: 'p',
      text: 'До нейромереж і YOLO комп’ютер бачить зображення як масив чисел. Якщо не розуміти цей рівень, важко пояснити, чому розтяг контрасту, {{resize}} або {{tiling}} так впливають на повноту.',
    },
    {
      type: 'p',
      text: 'Ваша задача — вирви на надвисокороздільних знімках. Почнемо з однієї {{tile}}: пікселі, канали, гістограма, фільтри й порогування. Це фундамент, на якому потім стоятиме CNN і детектор.',
    },
    {
      type: 'callout',
      tone: 'goal',
      title: 'Результат заняття',
      text: 'Ноутбук із ручною {{convolution}}, фільтрами й {{thresholding}} на ваших плитках + висновок, який {{contrast-stretch}} краще показує вирви.',
    },
    {
      type: 'h2',
      id: 'array',
      text: 'Зображення — це масив',
    },
    {
      type: 'p',
      text: 'Кольорове зображення має форму `H×W×C`: висота, ширина й кількість {{channel}}. Для звичайного фото `C=3` (RGB), для {{grayscale}} — `C=1`. Кожен {{pixel}} — число.',
    },
    {
      type: 'ul',
      items: [
        '**{{dtype}}** найчастіше `uint8`: цілі від 0 до 255. Моделі очікують `float32`, нормалізований до 0–1 або −1–1.',
        '**{{color-space}}**: RGB, BGR (типово в OpenCV), HSV, grayscale. Перед подачею в модель важливо знати, який простір використовує pretrained-мережа.',
        '**{{resize}}** змінює `H` і `W`. Для дрібних вирв це критично: зменшення кадру збільшує метри на піксель і «вбиває» пляму.',
      ],
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'BGR ≠ RGB',
      text: '`cv2.imread` читає у BGR, а Matplotlib показує RGB. Якщо забути конвертацію, трава стане синьою. Для навчання це не косметика: канали переплутаються.',
    },
    {
      type: 'h2',
      id: 'histogram',
      text: 'Гістограма й контраст',
    },
    {
      type: 'p',
      text: '{{histogram}} показує, скільки пікселів мають кожне значення яскравості. Якщо гістограма зсунута в темний діапазон, вирва й фон майже не відрізняються.',
    },
    {
      type: 'p',
      text: '{{contrast-stretch}} розтягує діапазон. Межі беруться за {{percentile|процентилями}}: p2–p98 — це середні 96% пікселів без крайніх викидів, p10–p90 — середні 80%. У вашій дисертації це {{percentile|p2–p98}} для мозаїки Esri і {{percentile|p10–p90}} для ортофотопланів. Різниця не косметична: вона змінює те, що бачить модель.',
    },
    {
      type: 'callout',
      tone: 'idea',
      title: 'На пальцях',
      text: 'Уявіть фото в темній кімнаті: очі бачать лише сірі плями. Ви беріть «криві яскравості» й розтягуєте їх на весь екран — з’являються деталі. Це і є {{contrast-stretch}}. Але якщо розтягнути шум, він теж стане видимим.',
    },
    {
      type: 'h2',
      id: 'convolution',
      text: 'Згортка вручну',
    },
    {
      type: 'p',
      text: '{{convolution}} — це ковзання маленького {{kernel}} по зображенню. У кожній позиції беремо сусідні пікселі, множимо на ваги ядра й додаємо. Результат — нове зображення, де підсилено те, на що реагує ядро.',
    },
    {
      type: 'callout',
      tone: 'idea',
      title: 'На пальцях: трафарет із числами',
      text: '{{kernel}} (він же **фільтр** чи **маска**) — це трафарет 3×3 з числами. Кладете його на 9 пікселів, множите кожен піксель на число під ним і складаєте: виходить **одне** нове число. Зсуваєте трафарет на піксель і повторюєте. Весь цей процес і є {{convolution}}.',
    },
    {
      type: 'p',
      text: 'Приклад. Ділянка 3×3 з вертикальною межею (зліва темно, справа світло): рядки `10 10 80`, тричі. Ядро «розмити» (дев’ять `1/9`) дає `(10·6 + 80·3) / 9 = 33` — межу розмито. Ядро «вертикальна межа» (кожен рядок `-1 0 1`) дає `3·(80−10) = 210` — межу знайдено. На рівній ділянці з самих `10` те саме ядро дає `0`. Отже, ядро — це «шаблон того, на що реагуємо»: результат великий там, де зображення на нього схоже.',
    },
    {
      type: 'code',
      lang: 'python',
      code: `import numpy as np

def conv2d(img, kernel):
    h, w = img.shape
    kh, kw = kernel.shape
    out = np.zeros((h - kh + 1, w - kw + 1), dtype=np.float32)
    for y in range(out.shape[0]):
        for x in range(out.shape[1]):
            patch = img[y:y+kh, x:x+kw]
            out[y, x] = (patch * kernel).sum()
    return out

blur = np.array([[1,1,1],[1,1,1],[1,1,1]], dtype=np.float32) / 9
edges = np.array([[-1,-1,-1],[-1,8,-1],[-1,-1,-1]], dtype=np.float32)`,
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'Саме це робить CNN',
      text: 'Згортковий шар у PyTorch — та сама операція, тільки ядро не задане вручну, а **вчиться** з даних. Тому розуміння ручної {{convolution}} робить `nn.Conv2d` прозорим.',
    },
    {
      type: 'h2',
      id: 'filters',
      text: 'Фільтри',
    },
    {
      type: 'ul',
      items: [
        '**{{blur}}** — усереднення сусідів; прибирає дрібний шум, але розмиває межі.',
        '**{{gaussian-blur}}** — зважене усереднення: центральний піксель важливіший. М’якше й природніше.',
        '**{{sharpen}}** — підсилює різницю з сусідами; підкреслює контури, але підсилює й шум.',
      ],
    },
    {
      type: 'h2',
      id: 'threshold',
      text: 'Порогування',
    },
    {
      type: 'p',
      text: '{{thresholding}} перетворює сірі пікселі на маску: `True`, якщо яскравість вище порогу, інакше `False`. Варіанти: простий binary, адаптивний (поріг локальний) і {{otsu}} (поріг підбирається автоматично за гістограмою).',
    },
    {
      type: 'code',
      lang: 'python',
      code: `import cv2

gray = cv2.imread("tile.png", cv2.IMREAD_GRAYSCALE)
blur = cv2.GaussianBlur(gray, (5,5), 0)
_, binary = cv2.threshold(blur, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
adaptive = cv2.adaptiveThreshold(blur, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
                                cv2.THRESH_BINARY, 31, 5)`,
    },
    {
      type: 'callout',
      tone: 'warn',
      title: 'Поріг — це ще не детектор',
      text: 'На яскравій плитці поріг знайде світлі плями, але тіні кущів і дахи теж стануть «вирвами». Тому далі будуть краї, контури, а потім нейромережа, яка вчиться на прикладах.',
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
          q: 'Що означає форма `H×W×C`?',
          a: 'Висота, ширина й кількість {{channel}}. Для кольорового RGB `C=3`, для {{grayscale}} `C=1`.',
        },
        {
          q: 'Чому `cv2.imread` і Matplotlib можуть показати різні кольори?',
          a: 'OpenCV читає BGR, Matplotlib очікує RGB. Потрібна конвертація `cv2.cvtColor(img, cv2.COLOR_BGR2RGB)`.',
        },
        {
          q: 'Що робить згортка?',
          a: 'Ковзає {{kernel}} по зображенню й обчислює зважену суму сусідів. У CNN ваги ядра вчаться.',
        },
        {
          q: 'Навіщо розтягувати контраст {{percentile|p2–p98}}?',
          a: 'Щоб прибрати екстремальні викиди й розтягнути робочий діапазон яскравості. Для мозаїки Esri це допомагає побачити вирви, які інакше губляться.',
        },
        {
          q: 'Чим Otsu відрізняється від звичайного порогу?',
          a: 'Otsu автоматично обирає поріг за гістограмою, максимізуючи різницю між двома класами яскравості.',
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
        'OpenCV documentation — [docs.opencv.org](https://docs.opencv.org/).',
        'NumPy documentation — [numpy.org/doc](https://numpy.org/doc/).',
        'Beetroot Academy, Computer Vision, заняття 1 «Зображення та фільтрація».',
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
      text: '`work/01-images/`: ноутбук із ручною {{convolution}}, фільтрами й порогуванням, монтаж «до/після» для 3–5 плиток і висновок, який {{contrast-stretch}} краще показує вирви.',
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
      text: 'Побачити знімок як числа: прочитати плитку, побудувати гістограму, зробити {{contrast-stretch}}, ручну {{convolution}}, фільтри й {{thresholding}}.',
    },
    {
      type: 'h2',
      id: 'prep',
      text: 'Передумови',
    },
    {
      type: 'ul',
      items: [
        'Google Colab або локальний Python: `numpy`, `opencv-python`, `matplotlib`.',
        '3–5 {{tile}} з вирвами й 3–5 фонових плиток (щоб порівняти поведінку фільтрів).',
      ],
    },
    {
      type: 'h2',
      id: 'steps',
      text: 'Покроково',
    },
    {
      type: 'h3',
      text: '1. Прочитайте зображення як масив',
    },
    {
      type: 'code',
      lang: 'python',
      code: `import cv2, numpy as np
import matplotlib.pyplot as plt

bgr = cv2.imread("tile.png")
rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
print(bgr.shape, bgr.dtype, rgb.shape, gray.shape)`,
    },
    {
      type: 'h3',
      text: '2. Гістограма й розтяг контрасту',
    },
    {
      type: 'code',
      lang: 'python',
      code: `def stretch(gray, p1, p2):
    lo, hi = np.percentile(gray, [p1, p2])
    return np.clip((gray - lo) * 255 / (hi - lo + 1e-9), 0, 255).astype(np.uint8)

p2_98 = stretch(gray, 2, 98)
p10_90 = stretch(gray, 10, 90)

plt.hist(gray.ravel(), bins=64); plt.title("histogram"); plt.show()`,
    },
    {
      type: 'h3',
      text: '3. Ручна згортка',
    },
    {
      type: 'p',
      text: 'Реалізуйте `conv2d` з теорії й застосуйте до `gray` (попередньо `astype(np.float32)`). Перевірте на маленькій матриці 5×5, щоб побачити результат очима.',
    },
    {
      type: 'h3',
      text: '4. Фільтри OpenCV',
    },
    {
      type: 'code',
      lang: 'python',
      code: `smooth = cv2.GaussianBlur(gray, (5,5), 0)
sharpen = cv2.filter2D(gray, -1, np.array([[0,-1,0],[-1,5,-1],[0,-1,0]]))
canny = cv2.Canny(smooth, 80, 160)

plt.figure(figsize=(12,4))
for i, (img, title) in enumerate([(gray,"gray"),(smooth,"gaussian"),(sharpen,"sharpen"),(canny,"canny")]):
    plt.subplot(1,4,i+1); plt.imshow(img, cmap="gray"); plt.title(title); plt.axis("off")
plt.show()`,
    },
    {
      type: 'h3',
      text: '5. Порогування й частка яскравих пікселів',
    },
    {
      type: 'code',
      lang: 'python',
      code: `_, otsu = cv2.threshold(smooth, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
bright_fraction = (otsu > 0).mean()
print("bright fraction", round(float(bright_fraction), 3))`,
    },
    {
      type: 'p',
      text: 'Порахуйте `bright_fraction` для плиток з вирвами й для фону. Це перша числова ознака, але ще не детектор: тіні й дахи можуть дати таку саму частку.',
    },
    {
      type: 'h2',
      id: 'checklist',
      text: 'Чекліст',
    },
    {
      type: 'checklist',
      items: [
        'Зображення прочитано, форма й dtype виведені.',
        'Побудовано гістограму.',
        'Порівняно {{percentile|p2–p98}} і {{percentile|p10–p90}} на плитці.',
        'Ручна згортка реалізована й перевірена.',
        'Застосовано blur, Gaussian, sharpen, Canny.',
        'Пораховано частку яскравих пікселів для crater і background.',
      ],
    },
    {
      type: 'h2',
      id: 'deliver',
      text: 'Що здати',
    },
    {
      type: 'p',
      text: '`work/01-images/`: ноутбук, монтаж «до/після», таблиця `tile | bright_fraction` для crater/background і 3–4 речення про те, який {{contrast-stretch}} і {{thresholding}} краще працюють на ваших знімках.',
    },
    {
      type: 'h2',
      id: 'success',
      text: 'Критерії успіху',
    },
    {
      type: 'ul',
      items: [
        'Пояснюєте, що таке {{pixel}}, {{channel}} і {{dtype}}.',
        'Можете вручну описати {{convolution}} й навіщо потрібен {{kernel}}.',
        'Розумієте, чому {{contrast-stretch}} впливає на видимість вирв.',
        'Знаєте, чому поріг сам по собі ще не є детектором.',
      ],
    },
  ],
}
