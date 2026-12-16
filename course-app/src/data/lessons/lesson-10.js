export default {
  number: '10',
  slug: 'drift-active-learning',
  title: 'Production I: доменний зсув і активне навчання',
  subtitle: 'Мозаїка ↔ ортофото, сезони й тіні — керований цикл покращення',
  eyebrow: 'Заняття 10',
  time: '50 хв теорії · 100 хв практики',
  source: 'Beetroot Academy, заняття 10 · personal-course/07',
  tags: ['drift', 'active learning', 'flywheel'],
  result:
    'Моніторинг моделі на новому батчі: confidence, low-conf частка, PSI/KS дрейфу й розріз за серіями + оцінка стратегій active learning і черга 50 кропів на розмітку.',
  theory: [
    {
      type: 'h2',
      id: 'meta',
      text: 'Мета й зв’язок із дисертацією',
    },
    {
      type: 'p',
      text: 'Ваш головний біль — не архітектура, а **дані**: мозаїка Esri ↔ ортофото, сезони, тіні кущів як хибні вирви, недобір дрібних плям. Це класичні {{domain-gap|domain shift}} і {{data-drift}}.',
    },
    {
      type: 'p',
      text: 'Заняття 08 дало чесну модель на grouped split (`grouped_C_s0`, test F1 0.619). Тепер питання продакшену: **як зрозуміти, що новий батч знімків змінився, і які кадри розмітити наступними**, не розмічаючи все підряд?',
    },
    {
      type: 'callout',
      tone: 'goal',
      title: 'Результат заняття',
      text: 'Моніторинг `val → test` (гістограма {{confidence}}, low-conf частка, метрики по серіях, PSI/KS вхідних ознак), оцінка стратегій {{active-learning}} на бюджеті кадрів і черга 50 кропів на розмітку + {{versioning}} і план наступного оберту {{data-flywheel}}.',
    },
    {
      type: 'h2',
      id: 'drifts',
      text: 'Data drift vs concept drift vs domain shift',
    },
    {
      type: 'ul',
      items: [
        '**{{data-drift}}** — змінився розподіл входів (інший сенсор, сезон, освітлення, стиснення).',
        '**{{concept-drift}}** — змінився зв’язок «вхід → мітка» (напр. новий тип боєприпасу або вирви, інші правила розмітки).',
        '**{{domain-gap|domain shift}}** — train і prod із різних «світів» (ортофото vs мозаїка, різна роздільність) — ваш випадок.',
      ],
    },
    {
      type: 'p',
      text: 'У нашому датасеті сім серій зйомки (`qgis_2026-04-28`, `loc`, `location`, `screenshot`, `tiles_yes`, два типи негативів). Навіть якщо модель навчалась на всіх серіях, **склад серій у новому батчі** змінює середню якість. Це і є практичний сигнал drift, який можна міряти без розмітки.',
    },
    {
      type: 'h2',
      id: 'monitoring',
      text: 'Моніторинг: що саме міряти',
    },
    {
      type: 'p',
      text: '{{monitoring}} у продакшені стежить за розподілом {{confidence}}, часткою low-confidence передбачень, частотою спрацювань на негативах і метриками на новій даті. У `work/10-drift/monitor.py` ми рахуємо для нового батчу `test` проти референсу `val` (робочий поріг 0.25 із заняття 08):',
    },
    {
      type: 'ul',
      items: [
        'P/R/F1 при фіксованому порозі 0.25 і матчингом IoU ≥ 0.5;',
        'розподіл confidence у смугах `<0.15`, `0.15–0.30`, `0.30–0.45`, `0.45–0.60`, `≥0.60` (передбачення від `conf≥0.10`, нижче — фоновий шум);',
        'частку `low-conf <0.25` — передбачень, що не дотягують до робочого порогу;',
        'метрики й low-conf **у розрізі серій**;',
        'вхідні ознаки кадру: brightness, contrast, sharpness (Laplacian), edge density, saturation — і PSI/KS проти референсу.',
      ],
    },
    {
      type: 'table',
      head: ['split', 'кадрів', 'рамок', 'P', 'R', 'F1', 'сер. top-conf', 'low-conf <0.25'],
      rows: [
        ['val', '113', '564', '0.704', '0.683', '**0.693**', '0.525', '0.486'],
        ['test', '75', '398', '0.639', '0.601', '**0.619**', '0.510', '0.544'],
      ],
    },
    {
      type: 'table',
      head: ['Серія test', 'кадрів', 'рамок', 'P', 'R', 'F1', 'low-conf <0.25'],
      rows: [
        ['`qgis_2026-04-28`', '41', '93', '0.709', '0.839', '**0.768**', '0.371'],
        ['`loc`', '14', '81', '0.735', '0.753', '0.744', '0.515'],
        ['`screenshot`', '8', '22', '0.640', '0.727', '0.681', '0.432'],
        ['`location`', '10', '201', '0.545', '0.418', '**0.473**', '0.638'],
        ['`neg_surface`', '2', '1', '0.0', '0.0', '0.0', '0.50'],
      ],
    },
    {
      type: 'p',
      text: 'На test F1 нижчий за val (0.693 → 0.619), а `low-conf <0.25` зросла на 5.8 в.п. (0.486 → 0.544). Головна проблема — серія `location`: **117 із 159 FN (74 %)** і F1 0.473. У ній високі кадри 4225×2509 стискаються до 640, вирви дрібні — це той самий {{small-objects}}/масштаб із занять 06–08, тепер видимий як моніторинговий сигнал.',
    },
    {
      type: 'callout',
      tone: 'warn',
      title: 'Пастка: агрегатна гістограма заспокоює',
      text: 'Розподіл confidence на всьому test майже не зсунувся (PSI 0.040 < 0.1). Якби ви дивились лише на загальну гістограму, то пропустили б провал recall у `location` і зростання low-conf усередині серії. Моніторити треба й **розрізи**: серія, сенсор, роздільність, сезон.',
    },
    {
      type: 'h2',
      id: 'drift-metrics',
      text: 'PSI і KS: як міряти зсув',
    },
    {
      type: 'p',
      text: '**PSI (Population Stability Index)** порівнює частки у фіксованих смугах: `PSI = Σ (p − q) · ln(p/q)`. Практичні пороги: `<0.1` — зсуву немає, `0.1–0.25` — помірний, `>0.25` — суттєвий. **KS (Kolmogorov–Smirnov)** — максимальна різниця емпіричних CDF; не залежить від бінування, але чутливий до малих вибірок.',
    },
    {
      type: 'code',
      lang: 'python',
      code: `import numpy as np

def psi(ref, cur, edges):
    p, _ = np.histogram(ref, bins=edges)
    q, _ = np.histogram(cur, bins=edges)
    p = np.clip(p / max(p.sum(), 1), 1e-6, None)
    q = np.clip(q / max(q.sum(), 1), 1e-6, None)
    return float(np.sum((p - q) * np.log(p / q)))

edges = [0, .15, .30, .45, .60, 1.01]
# ref_conf — confidence на val, cur_conf — на новому батчі
print("conf PSI =", psi(ref_conf, cur_conf, edges))`,
    },
    {
      type: 'table',
      head: ['Розріз test', 'кадрів', 'conf PSI', 'top-conf KS', 'brightness KS', 'contrast KS', 'sharpness KS', 'edge KS'],
      rows: [
        ['усі', '75', '0.040', '0.095', '0.113', '0.092', '0.113', '0.136'],
        ['`qgis_2026-04-28`', '41', '0.032', '0.150', '0.149', '0.133', '0.176', '0.194'],
        ['`loc`', '14', '0.009', '0.156', '**0.309**', '0.304', '0.151', '**0.312**'],
        ['`screenshot`', '8', '0.073', '**0.312**', '**0.312**', '0.312', '**0.375**', '0.312'],
        ['`location`', '10', '**0.125**', '**0.323**', '**0.439**', '**0.446**', '**0.392**', '**0.469**'],
      ],
    },
    {
      type: 'p',
      text: 'У `location` вхідні ознаки зсунуті найсильніше: brightness 0.312 → 0.358, contrast 0.070 → 0.086, edge density 0.146 → 0.214 (світліше, різкіше, більше деталей). `neg_surface` має лише 2 кадри, його PSI 6.56 — артефакт крихітної вибірки, не висновок. Пороги KS варто трактувати як «привід перевірити очима», а не як автоматичний вирок.',
    },
    {
      type: 'callout',
      tone: 'idea',
      title: 'Правило моніторингу',
      text: 'Тригер на новий оберт: `conf PSI > 0.25`, або `brightness/edge KS > 0.3` у будь-якій серії, або `low-conf <0.25` зросла більш ніж на 5 в.п. проти референсу, або F1 по серії < 0.6. У нас `location` F1 0.473 — уже тригер.',
    },
    {
      type: 'h2',
      id: 'active',
      text: 'Активне навчання: кого розмічати наступним',
    },
    {
      type: 'p',
      text: 'Замість розмічати все підряд — {{active-learning}} вибирає **найінформативніші** кадри/об’єкти. У детекції з одним класом немає класової ентропії, тому використовують впевненість окремих детекцій:',
    },
    {
      type: 'ul',
      items: [
        '**`entropy`** — двійкова ентропія `h(p) = −p·log₂p − (1−p)·log₂(1−p)` для кожної детекції; кадр отримує максимум. Найвища невпевненість біля `p≈0.5`.',
        '**`least_conf`** — `1 − max_conf` кадру: кадри з найслабшою top-confidence детекцією.',
        '**`diverse`** — farthest-first у просторі ознак кадру (brightness, contrast, width, height…): покриття різних умов без підглядання в `confidence`.',
        '**`random`** — базова лінія: скільки помилок ловить випадковий відбір.',
      ],
    },
    {
      type: 'p',
      text: 'У `active_queue.py` ми оцінюємо стратегії на **розміченому** `test` (75 кадрів, 294 об’єктних помилки FP+FN): відбір міток не бачить, але ми перевіряємо, яку частку помилок він узяв би. У проді такої розмітки немає — це вимірювання потенціалу стратегії.',
    },
    {
      type: 'table',
      head: ['Стратегія', '20 % (15 кадрів)', '30 % (22)', '50 % (38)'],
      rows: [
        ['**`entropy`**', '**39.5 %**', '**55.4 %**', '**71.8 %**'],
        ['`random` (сер. ± std)', '20.2 ± 9.3 %', '29.7 ± 10.8 %', '50.2 ± 11.4 %'],
        ['`diverse`', '14.3 %', '29.6 %', '37.4 %'],
        ['`least_conf`', '7.8 %', '19.7 %', '43.9 %'],
      ],
    },
    {
      type: 'ul',
      items: [
        '`entropy` на 20 % бюджету ловить **удвічі більше** помилок за random (39.5 % проти 20.2 %), на 50 % — 71.8 % проти 50.2 %.',
        '`least_conf` не кращий за random за часткою проблемних кадрів і гірший за об’єктними помилками: він тягне кадри з малою кількістю детекцій, а більшість FP/FN живе в щільних кадрах `location`.',
        '`entropy` вибирає кадри з багатьма прикордонними детекціями — саме там концентрація помилок. `diverse` без uncertainty не замінює сигнал невпевненості.',
      ],
    },
    {
      type: 'p',
      text: 'Черга на розмітку: **50 кропів** із передбачень `conf ∈ [0.15, 0.45)`, відсортованих за спаданням двійкової ентропії (`out/queue/q001.jpg … q050.jpg`, метадані `out/queue.csv`, монтаж `out/active_queue.png`). Фактично всі 50 мають `conf 0.403–0.448` (ентропія 0.972–0.992), розподіл: `loc` 18, `location` 17, `qgis_2026-04-28` 13, `screenshot` 2.',
    },
    {
      type: 'code',
      lang: 'powershell',
      code: `cd work/10-drift
python monitor.py --splits val test --baseline val --current test
python active_queue.py --split test --n 50`,
    },
    {
      type: 'h2',
      id: 'flywheel',
      text: 'Data flywheel і версіонування',
    },
    {
      type: 'p',
      text: '{{data-flywheel}} — це цикл: продукт → нові дані → відбір складних → розмітка → донавчання → краща модель → знову моніторинг. Кожен оберт має бути **відтворюваним**: фіксуємо версію датасету, split, seed, препроцесинг, поріг і метрики ({{reproducibility}}, {{versioning}}).',
    },
    {
      type: 'table',
      head: ['Версія', 'Дані', 'Препроцесинг', 'split', 'conf', 'Метрика', 'Примітка'],
      rows: [
        ['`/9`', '606', '—', '—', '0.20', 'повнота ~25 %', 'база'],
        ['`/15`', '+46', '2–98', '—', '0.45', 'повнота 82 % (18/22)', 'донавчання'],
        ['`local_C_s0`', '751 (563/113/75)', 'imgsz 640', 'grouped', '0.25', 'test mAP50 0.665 · F1 0.619', 'YOLO26-n, режим C, seed 0'],
        ['`next`', '+50 кропів із queue', 'imgsz 640 (+ тайлінг)', 'новий grouped', 'переобрати на valid', '—', 'після розмітки черги'],
      ],
    },
    {
      type: 'p',
      text: '`work/10-drift/versions.csv` містить цю таблицю з джерелами, а `flywheel_plan.md` — план: розмітити 50 кропів, закрити дірку `location` (нові кадри + тайлінг), донавчити `vNext`, переобрати поріг **на valid** і повторити моніторинг. Не забувайте про помилку відбору негативів із заняття 07: перевіряйте кропи очима, а не лише за назвою.',
    },
    {
      type: 'h2',
      id: 'plain',
      text: 'На пальцях',
    },
    {
      type: 'callout',
      tone: 'idea',
      title: 'Літо, зима й колесо',
      text: 'Модель, яка вчилася на **літніх** фото, взимку бачить сніг і губиться — це {{domain-gap|domain shift}}. Моніторинг — це датчики на заводі: вони пищать, коли сировина змінилася (brightness/edge KS, low-conf зросла). {{active-learning}} — коли ви не фотографуєте все поле, а показуєте моделі саме ті кадри, де вона **найбільше сумнівається**: у нас `entropy` витягнула 39.5 % помилок із 20 % кадрів, тоді як random — лише 20.2 %. {{data-flywheel}} — це колесо: складні кадри → розмітка → донавчання → краща модель → легше знайти наступні складні. Головне — фіксувати версію на кожному оберті.',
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
          q: 'Чим `data drift` відрізняється від `concept drift`?',
          a: '{{data-drift}} — змінився розподіл входів; {{concept-drift}} — змінився зв’язок входу й мітки.',
        },
        {
          q: 'Що таке domain shift у вашому випадку?',
          a: 'Навчання на ортофотопланах/одній серії, а {{inference}} на мозаїці Esri або іншому сезоні/роздільності — різні «світи» зображень.',
        },
        {
          q: 'Чому активне навчання економить розмітку?',
          a: 'Розмічаємо не все, а найінформативніші кадри: у нас `entropy` бере 20 % кадрів і ловить 39.5 % помилок проти 20.2 % у випадкового відбору.',
        },
        {
          q: 'Які сигнали моніторингу вказують на потребу донавчання?',
          a: 'Зростання частки low-confidence, падіння метрик на новій даті/серії, PSI>0.25 або зсув вхідних ознак (brightness/edge KS >0.3).',
        },
        {
          q: 'Чому не можна довіряти лише загальному PSI confidence?',
          a: 'У нас загальний PSI 0.040, але в серії `location` F1 0.473 і 117 із 159 FN; зсув усередині серії маскується складом батчу.',
        },
        {
          q: 'Чому `least_conf` виявився гіршим за `entropy`?',
          a: '`least_conf` за max_conf вибирає кадри з малою кількістю детекцій, а більшість об’єктних помилок — у щільних кадрах; `entropy` тягне кадри з багатьма прикордонними детекціями.',
        },
        {
          q: 'Навіщо версіонувати датасет і модель разом?',
          a: 'Щоб результат був відтворюваним і захищеним: модель без версії даних і порогу не можна перевірити чи повторити.',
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
        'Rabanser et al. *Failing Loudly*, 2019 — [arXiv:1810.11953](https://arxiv.org/abs/1810.11953).',
        'Settles B. *Active Learning Literature Survey*, 2009.',
        'Quiñonero-Candela et al. *Dataset Shift in Machine Learning*, MIT Press, 2008.',
        'Sculley et al. *Hidden Technical Debt in ML Systems*, NeurIPS 2015.',
        'Beetroot Academy, заняття 10 «Production: drift і active learning».',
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
      text: '`work/10-drift/`: `out/monitor_metrics.csv`, `out/confidence_hist.csv`, `out/drift_summary.csv`, `out/active_eval.csv`, `out/queue.csv` + 50 кропів, `out/active_queue.png`, заповнені `versions.csv` і `flywheel_plan.md`, висновок для розділу про моніторинг.',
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
      text: 'Побудувати моніторинг `val → test` із розрізом за серіями й PSI/KS, оцінити стратегії {{active-learning}} на бюджеті кадрів, сформувати чергу 50 кропів і план наступного оберту {{data-flywheel}}.',
    },
    {
      type: 'h2',
      id: 'prep',
      text: 'Передумови',
    },
    {
      type: 'ul',
      items: [
        'Модель заняття 08: `work/08-finetune/runs/grouped_C_s0/weights/best.pt`, робочий поріг `conf=0.25`.',
        'Grouped split заняття 07: `work/07-data/data/grouped` і `out/manifest_split.csv`.',
        'Робоча тека `work/10-drift/`: `monitor.py`, `active_queue.py`, `lesson-10-starter.ipynb`, `versions.csv`, `flywheel_plan.md`.',
        'GPU бажана: `monitor.py` проганяє 188 кадрів `val+test` (~1–2 хв на RTX 4060).',
      ],
    },
    {
      type: 'h2',
      id: 'steps',
      text: 'Покроково',
    },
    {
      type: 'h3',
      text: '1. Запустіть моніторинг',
    },
    {
      type: 'code',
      lang: 'powershell',
      code: `cd work/10-drift
python monitor.py --selftest
python active_queue.py --selftest
python monitor.py --splits val test --baseline val --current test`,
    },
    {
      type: 'p',
      text: '`monitor.py` зберігає `out/detections.csv` (усі передбачення від `conf≥0.01`), `out/images.csv`, `out/confidence_hist.csv`, `out/monitor_metrics.csv`, `out/drift_summary.csv`. Гістограма й low-conf рахуються від `conf≥0.10`, щоб не змішувати корисні детекції з фоновим шумом.',
    },
    {
      type: 'h3',
      text: '2. Подивіться на гістограму й серії',
    },
    {
      type: 'p',
      text: 'Ноутбук, розділ 1: побудуйте гістограму `val` vs `test` (у нас `≥0.60`: 5.4 % → 3.3 %, `<0.15`: 21.2 % → 26.3 %). Потім відкрийте `out/monitor_metrics.csv` і знайдіть серію з найгіршим F1 — це `location` (0.473, 117 із 159 FN, low-conf 0.638).',
    },
    {
      type: 'h3',
      text: '3. Порахуйте drift вхідних ознак',
    },
    {
      type: 'p',
      text: '`out/drift_summary.csv` показує PSI/KS для confidence і п’яти ознак зображення. Загальний `conf_psi` = 0.040 (зсуву немає), але в `location` `brightness KS` 0.439, `contrast KS` 0.446, `edge KS` 0.469; `loc` має brightness/edge KS ≈ 0.31; `screenshot` — sharpness KS 0.375. Пам’ятайте: `neg_surface` (2 кадри) не інтерпретується.',
    },
    {
      type: 'h3',
      text: '4. Оцініть стратегії active learning',
    },
    {
      type: 'code',
      lang: 'powershell',
      code: `python active_queue.py --split test --n 50`,
    },
    {
      type: 'p',
      text: '`out/active_eval.csv` містить частку об’єктних помилок FP+FN (усього 294 на test), яку ловить бюджет 20/30/50 % кадрів. `entropy` дає 39.5 / 55.4 / 71.8 %, random — 20.2 / 29.7 / 50.2 %, `diverse` — 14.3 / 29.6 / 37.4 %, `least_conf` — 7.8 / 19.7 / 43.9 %.',
    },
    {
      type: 'h3',
      text: '5. Перевірте чергу на розмітку',
    },
    {
      type: 'p',
      text: '`out/queue/q001.jpg … q050.jpg` — 50 кропів із `conf ∈ [0.15, 0.45)`, відсортованих за ентропією; `out/queue.csv` містить джерело, серію, `conf`, ентропію й координати; `out/active_queue.png` — монтаж топ-12. Відкрийте кропи й позначте в них: справжня вирва / тінь / край / шум.',
    },
    {
      type: 'h3',
      text: '6. Заповніть версійну таблицю й план',
    },
    {
      type: 'p',
      text: '`versions.csv` уже містить `/9 → /15 → local_C_s0 → next`; допишіть рядок `next` після реального донавчання. `flywheel_plan.md` описує кроки: розмітити чергу, закрити `location` новими кадрами/тайлінгом, донавчити `vNext`, переобрати поріг на valid і повторити моніторинг.',
    },
    {
      type: 'h2',
      id: 'checklist',
      text: 'Чекліст',
    },
    {
      type: 'checklist',
      items: [
        'Побудовано гістограму confidence й метрики `out/monitor_metrics.csv`.',
        'Пораховано drift (PSI/KS) і пояснено, чому загальний PSI малий, а `location` — тригер.',
        'Оцінено стратегії active learning на бюджеті 20/30/50 % (`out/active_eval.csv`).',
        'Сформовано чергу 50 кропів (`out/queue.csv`, `out/queue/`).',
        'Заповнено `versions.csv` і `flywheel_plan.md`.',
      ],
    },
    {
      type: 'h2',
      id: 'deliver',
      text: 'Що здати',
    },
    {
      type: 'p',
      text: '`work/10-drift/`: `out/monitor_metrics.csv`, `out/confidence_hist.csv`, `out/drift_summary.csv`, `out/active_eval.csv`, `out/queue.csv` + 50 кропів, `out/active_queue.png`, заповнені `versions.csv` і `flywheel_plan.md`, висновок для розділу про моніторинг.',
    },
    {
      type: 'h2',
      id: 'success',
      text: 'Критерії успіху',
    },
    {
      type: 'ul',
      items: [
        'Розрізняєте {{data-drift}}, {{concept-drift}} і {{domain-gap|domain shift}}.',
        'Пояснюєте, чому агрегатний PSI confidence може бути малим, а серія — провалюватись.',
        'Можете пояснити, чому {{active-learning}} дешевший за суцільну розмітку, і чому `entropy` обійшов `least_conf`.',
        'Кожне число має джерело: `out/*.csv` або конкретний прогін.',
      ],
    },
  ],
}
