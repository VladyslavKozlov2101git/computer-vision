export default {
  number: '07',
  slug: 'data-labeling',
  title: 'Дані для CV: збір, розмітка й формати',
  subtitle: 'Data-centric AI, Roboflow vs CVAT, YOLO/COCO/VOC і grouped split без витоку',
  eyebrow: 'Заняття 07',
  time: '50 хв теорії · 100 хв практики',
  source: 'Beetroot Academy, заняття 7 · personal-course/02',
  tags: ['Roboflow', 'CVAT', 'formats'],
  result:
    'Власний розмічений датасет у YOLO-форматі + grouped split і manifest, готові до тренування.',
  theory: [
    {
      type: 'h2',
      id: 'meta',
      text: 'Мета й зв’язок із дисертацією',
    },
    {
      type: 'p',
      text: 'У вашій роботі головний біль — не архітектура, а **дані**: 606 зображень за статтею, 46 плиток донавчання, 15 позитивів, 15 часових негативів і 16 поверхневих негативів.',
    },
    {
      type: 'p',
      text: 'Це і є {{data-centric}}: якість даних і розмітки часто важить більше за вибір моделі. Заняття систематизує збір, {{annotation}}, формати й чесний split.',
    },
    {
      type: 'callout',
      tone: 'goal',
      title: 'Результат заняття',
      text: 'Власний {{dataset}} у {{yolo-format}} + {{grouped-split}} за полями/датами + {{manifest}} і короткий звіт про {{imbalance}} та шум.',
    },
    {
      type: 'h2',
      id: 'data-centric',
      text: 'Data-centric AI',
    },
    {
      type: 'p',
      text: 'Data-centric AI означає: спершу дивимось на дані, а не на модель. Якщо в {{dataset}} багато шуму, однакових плиток або перекосу класів, найкраща архітектура не врятує.',
    },
    {
      type: 'ul',
      items: [
        '**{{annotation}}** — рамки, класи, маски й правила, за якими їх ставлять.',
        '**{{imbalance}}** — фону зазвичай набагато більше, ніж вирв. Це впливає на {{precision}} і {{recall}}.',
        '**Шум** — неправильні або суперечливі мітки. Лікування: перехресна перевірка й чіткі правила.',
      ],
    },
    {
      type: 'h2',
      id: 'tools',
      text: 'Roboflow vs CVAT',
    },
    {
      type: 'p',
      text: '{{roboflow}} — хмарний інструмент: розмітка, аугментація, версії й експорт у багатьох форматах. {{cvat}} — відкритий, часто локальний, добре працює з відео й полігонами.',
    },
    {
      type: 'table',
      head: ['Критерій', 'Roboflow', 'CVAT'],
      rows: [
        ['Старт', 'швидко, у браузері', 'потрібен сервер або хмара'],
        ['Формати', 'YOLO, COCO, VOC, TFRecord', 'YOLO, COCO, VOC, masks'],
        ['Відео/трекінг', 'обмежено', 'сильна сторона'],
        ['Ваш кейс', 'основна розмітка плиток', 'полігони, маски, перевірка'],
      ],
    },
    {
      type: 'h2',
      id: 'formats',
      text: 'Формати датасетів',
    },
    {
      type: 'ul',
      items: [
        '**{{yolo-format}}** — `images/` + `labels/`, один `.txt` на зображення: `class cx cy w h` у частках 0–1.',
        '**{{coco-format}}** — один JSON із `images`, `annotations`, `categories`; зручний для аналізу й конвертацій.',
        '**{{pascal-voc}}** — XML на кожне зображення з `xmin/ymin/xmax/ymax`.',
      ],
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'Не змішуйте координати',
      text: 'YOLO зберігає центр і розміри у **частках** від ширини/висоти, COCO — абсолютні пікселі `xmin/ymin/width/height`. Помилка тут дає рамки в неправильному місці.',
    },
    {
      type: 'h2',
      id: 'leakage',
      text: 'Витік даних і grouped split',
    },
    {
      type: 'p',
      text: 'Якщо плитки перекриваються на 83 % або це той самий клаптик у різні дати, випадковий split закидає «близнюків» у train і test. Це {{data-leakage}}, і {{map}} стає оптимістичним.',
    },
    {
      type: 'p',
      text: 'Лікування — {{grouped-split}} за полем, датою або географічним блоком. Усі плитки одного поля потрапляють лише в train або лише в test.',
    },
    {
      type: 'h2',
      id: 'manifest',
      text: 'Manifest і версіонування',
    },
    {
      type: 'p',
      text: '{{manifest}} — таблиця з `file`, `field`, `date`, `split`, `source`, `label`. Вона робить {{versioning}} датасету відтворюваним: видно, які плитки куди потрапили й чому.',
    },
    {
      type: 'h2',
      id: 'quality',
      text: 'Якість розмітки',
    },
    {
      type: 'p',
      text: 'Правила мають бути письмовими: що вважаємо вирвою, чи включаємо тіні, як поводимось із частково видимими плямами. Перехресна анотація 20 % плиток показує узгодженість.',
    },
    {
      type: 'h2',
      id: 'plain',
      text: 'На пальцях',
    },
    {
      type: 'callout',
      tone: 'idea',
      title: 'Підручник для учня',
      text: 'Модель — це учень, а {{dataset}} — підручник. Якщо в підручнику половина відповідей неправильна або всі задачі однакові, учень вивчить неправильне. {{data-centric}} — це перевірити підручник **до** іспиту.',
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
          q: 'Чому data-centric важливий для вирв?',
          a: 'Даних мало й вони дисбалансовані; шум і {{data-leakage}} можуть завищити метрики сильніше, ніж впливає вибір моделі.',
        },
        {
          q: 'Чим YOLO-формат відрізняється від COCO?',
          a: '{{yolo-format}} — окремі `.txt` із нормалізованими `cx cy w h`; {{coco-format}} — один JSON з абсолютними координатами й категоріями.',
        },
        {
          q: 'Що таке grouped split?',
          a: 'Поділ за полем/датою/блоком, щоб плитки одного джерела не потрапили одночасно в train і test.',
        },
        {
          q: 'Навіщо manifest?',
          a: 'Щоб зафіксувати походження, split і версію кожної плитки й відтворити експеримент.',
        },
        {
          q: 'Як перевірити якість розмітки?',
          a: 'Письмові правила, перехресна анотація частини плиток і аналіз суперечливих випадків.',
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
        'Roboflow Docs — [docs.roboflow.com](https://docs.roboflow.com/).',
        'CVAT — [cvat.ai](https://www.cvat.ai/).',
        'Ultralytics Dataset formats — [docs.ultralytics.com](https://docs.ultralytics.com/datasets/).',
        'Beetroot Academy, заняття 7 «Дані для CV: збір і розмітка».',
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
      text: '`work/07-data/`: {{dataset}} у {{yolo-format}}, `manifest.csv` із {{grouped-split}}, експорт у {{coco-format}} і короткий звіт про {{imbalance}}, шум і правила розмітки.',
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
      text: 'Зібрати або перевірити невеликий {{dataset}}, розмітити його за правилами, експортувати у два формати й зробити {{grouped-split}} без {{data-leakage}}.',
    },
    {
      type: 'h2',
      id: 'prep',
      text: 'Передумови',
    },
    {
      type: 'ul',
      items: [
        'Доступ до {{roboflow}} або {{cvat}}.',
        '100–200 {{tile}} (вирви, фон, часові й поверхневі негативи).',
        'Список полів/дат для {{grouped-split}}.',
      ],
    },
    {
      type: 'h2',
      id: 'steps',
      text: 'Покроково',
    },
    {
      type: 'h3',
      text: '1. Зберіть плитки',
    },
    {
      type: 'p',
      text: 'Складіть у теку `raw/` позитиви, фонові плитки й негативи. Одразу заведіть `manifest.csv` із полем, датою, сенсором і джерелом.',
    },
    {
      type: 'h3',
      text: '2. Розмітьте за правилами',
    },
    {
      type: 'p',
      text: 'У {{roboflow}} або {{cvat}} поставте рамки на вирви. Запишіть правила: що вважаємо межею, чи включаємо тінь, як позначаємо частково видимі плями. Перевірте 20 % плиток повторно.',
    },
    {
      type: 'h3',
      text: '3. Експорт у YOLO',
    },
    {
      type: 'p',
      text: 'Експорт дає структуру `images/train`, `images/val`, `labels/train`, `labels/val` і `data.yaml`. Перевірте, що кількість `.txt` збігається з кількістю зображень.',
    },
    {
      type: 'code',
      lang: 'text',
      code: `data/yolo/
├── images/train/*.jpg
├── images/val/*.jpg
├── labels/train/*.txt
├── labels/val/*.txt
└── data.yaml`,
    },
    {
      type: 'h3',
      text: '4. Конвертація у COCO',
    },
    {
      type: 'p',
      text: 'Roboflow може експортувати {{coco-format}} напряму. Якщо потрібна конвертація вручну, перетворіть нормалізовані координати YOLO в абсолютні пікселі: `xmin = (cx - w/2) * W`, `ymin = (cy - h/2) * H`.',
    },
    {
      type: 'code',
      lang: 'python',
      code: `import json
from pathlib import Path

root = Path("data/yolo")
out = {"images": [], "annotations": [], "categories": [{"id": 0, "name": "crater"}]}
ann_id = 0
for split in ["train", "val"]:
    for img in (root / "images" / split).glob("*.jpg"):
        W, H = 640, 640
        out["images"].append({"id": len(out["images"]), "file_name": f"{split}/{img.name}",
                              "width": W, "height": H})
        txt = root / "labels" / split / (img.stem + ".txt")
        if txt.exists():
            for line in txt.read_text().splitlines():
                cls, cx, cy, w, h = map(float, line.split())
                out["annotations"].append({
                    "id": ann_id, "image_id": len(out["images"]) - 1,
                    "category_id": int(cls),
                    "bbox": [(cx-w/2)*W, (cy-h/2)*H, w*W, h*H],
                    "area": w*W*h*H, "iscrowd": 0})
                ann_id += 1
Path("coco.json").write_text(json.dumps(out, indent=2))`,
    },
    {
      type: 'h3',
      text: '5. Grouped split і manifest',
    },
    {
      type: 'code',
      lang: 'python',
      code: `import csv

rows = list(csv.DictReader(open("manifest.csv", encoding="utf-8")))
fields = sorted({r["field"] for r in rows})
if len(fields) < 3:
    raise SystemExit("Потрібно щонайменше 3 поля для grouped split")

test_fields = set(fields[-1:])
val_fields = set(fields[-2:-1])
for r in rows:
    r["split"] = "test" if r["field"] in test_fields else (
        "val" if r["field"] in val_fields else "train")

with open("manifest_split.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=rows[0].keys())
    w.writeheader(); w.writerows(rows)
print({s: sum(r["split"] == s for r in rows) for s in ["train","val","test"]})`,
    },
    {
      type: 'p',
      text: 'Перевірте, що жодне поле не зустрічається у двох split-ах. Це і є захист від {{data-leakage}}.',
    },
    {
      type: 'h3',
      text: '6. Порахуйте дисбаланс і шум',
    },
    {
      type: 'p',
      text: 'Порахуйте кількість вирв і фонових плиток, середню площу рамки, частку порожніх `.txt`. Запишіть, які класи й текстури недопредставлені.',
    },
    {
      type: 'h2',
      id: 'checklist',
      text: 'Чекліст',
    },
    {
      type: 'checklist',
      items: [
        '100–200 плиток зібрані й внесені в manifest.',
        'Правила розмітки записані.',
        'Перехресна перевірка 20 % виконана.',
        'Експорт YOLO перевірено.',
        'Отримано COCO-версію.',
        'Grouped split не перетинає поля/дати.',
        'Пораховано дисбаланс і шум.',
      ],
    },
    {
      type: 'h2',
      id: 'deliver',
      text: 'Що здати',
    },
    {
      type: 'p',
      text: '`work/07-data/`: {{dataset}}, `manifest_split.csv`, `coco.json`, `data.yaml` і звіт про правила, {{imbalance}} та ризики {{data-leakage}}.',
    },
    {
      type: 'h2',
      id: 'success',
      text: 'Критерії успіху',
    },
    {
      type: 'ul',
      items: [
        'Пояснюєте різницю {{yolo-format}}, {{coco-format}} і {{pascal-voc}}.',
        'Можете показати, чому ваш split не має {{data-leakage}}.',
        'Розумієте, як {{imbalance}} вплине на метрики.',
      ],
    },
  ],
}
