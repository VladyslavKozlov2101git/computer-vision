export default {
  number: '04',
  slug: 'resnet18-transfer-learning',
  title: 'Transfer learning на ResNet18',
  subtitle: 'Класифікація плиток «вирва / фон» на переднавченій мережі',
  eyebrow: 'Заняття 04',
  time: '50 хв теорії · 90 хв практики',
  source: 'Beetroot Academy, заняття 4 · technologies/08-resnet18.md',
  tags: ['ResNet18', 'transfer learning', 'classification'],
  result:
    'Класифікатор плиток на ResNet18 + криві train/val, confusion matrix і висновок про domain gap.',
  theory: [
    {
      type: 'h2',
      id: 'meta',
      text: 'Мета й зв’язок із дисертацією',
    },
    {
      type: 'p',
      text: 'У занятті 3 ви навчили маленьку CNN з нуля. Це працює на 200–300 плитках, але для реального датасету краще взяти {{pretrained}} мережу, яка вже бачила мільйони зображень.',
    },
    {
      type: 'p',
      text: 'Для вашої задачі це проміжний крок: {{tile-classification}} — навчитися розрізняти плитку з вирвою і фон, а вже потім переходити до {{bbox}} й YOLO. {{transfer-learning}} дає сильний старт навіть на малих даних.',
    },
    {
      type: 'callout',
      tone: 'goal',
      title: 'Результат заняття',
      text: 'Класифікатор плиток на {{resnet18|ResNet18}} + {{learning-curve}} train/val, {{confusion-matrix}} і висновок про {{domain-gap}}.',
    },
    {
      type: 'h2',
      id: 'transfer',
      text: 'Що таке transfer learning',
    },
    {
      type: 'p',
      text: 'Мережа, навчена на ImageNet, уже вміє бачити {{edge}}, текстури, форми й частини об’єктів. Ми не вчимо її з нуля, а **переносимо** ці ознаки й доучуємо під свою задачу.',
    },
    {
      type: 'ul',
      items: [
        '**{{pretrained}}** — ваги, навчені на великому наборі (ImageNet).',
        '**{{backbone}}** — частина мережі, що виділяє ознаки.',
        '**{{head}}** — вихідний шар; для нової задачі його замінюють.',
        '**{{classification}}** — наша перша задача: «вирва / фон» для плитки.',
      ],
    },
    {
      type: 'h2',
      id: 'strategies',
      text: 'Freeze vs unfreeze',
    },
    {
      type: 'ul',
      items: [
        '**{{feature-extraction}}** — {{freeze}} {{backbone}}, тренуємо лише {{head}}. Швидко й безпечно при малих даних.',
        '**{{fine-tuning}}** — розморожуємо частину або весь backbone з малим {{learning-rate}}. Точніше, але ризик {{overfitting}}.',
        'Стратегія за замовчуванням: спершу freeze, потім unfreeze останнього блоку й порівняти.',
      ],
    },
    {
      type: 'h2',
      id: 'resnet',
      text: 'ResNet18',
    },
    {
      type: 'p',
      text: 'ResNet18 — 18-шарова згорткова мережа з residual-зв’язками. Вона легка (≈11 млн параметрів), швидко тренується й добре працює як baseline для {{classification}}.',
    },
    {
      type: 'p',
      text: 'ResNet приймає вхід 224×224 і повертає 1000 класів ImageNet. Ми замінюємо останній повнозв’язний шар на `Linear(512, 2)` — і отримуємо класифікатор вирв.',
    },
    {
      type: 'h2',
      id: 'curves',
      text: 'Криві train/val',
    },
    {
      type: 'p',
      text: '{{learning-curve}} показують, чи модель вчиться. Якщо train loss падає, а val loss росте — це {{overfitting}}. Якщо обидві криві високі й не падають — {{underfitting}}.',
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'Дивіться на розрив',
      text: 'Не лише на фінальне число. Розрив між train і val говорить про узагальнення більше, ніж один графік accuracy.',
    },
    {
      type: 'h2',
      id: 'confusion',
      text: 'Confusion matrix і метрики',
    },
    {
      type: 'p',
      text: '{{confusion-matrix}} показує, скільки плиток модель назвала правильно й у який бік помилилась. З неї рахують {{precision}}, {{recall}} і {{f1}} для кожного класу.',
    },
    {
      type: 'p',
      text: 'Для вирв важлива {{recall}}: пропущена вирва — це помилка в підрахунку. Але якщо модель знаходить усе підряд, {{precision}} падає, і з’являються хибні на текстурах.',
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'Тут ще немає рамок',
      text: 'Класифікатор повертає лише клас і ймовірність для всієї плитки — координат вирв у нього немає. Рамки ({{bbox}}) з’являться в занятті 5: у `work/05-yolo` вже є predict, overlay і донавчений `crater_exp.pt`, який обводить реальні вирви.',
    },
    {
      type: 'h2',
      id: 'augmentation',
      text: 'Аугментація',
    },
    {
      type: 'p',
      text: '{{augmentation}} штучно розширює набір: повороти, віддзеркалення, зміна яскравості, шум. Для вирв обертання безпечне — у плями немає виділеного напрямку.',
    },
    {
      type: 'h2',
      id: 'domain',
      text: 'Доменний розрив',
    },
    {
      type: 'p',
      text: 'Модель навчалася на ортофотопланах, а на вхід приходить мозаїка Esri з JPEG-артефактами. Це {{domain-gap}}: повнота падає, хибні на текстурах ростуть. {{contrast-stretch}} і донавчання на цільовому сенсорі — частина лікування.',
    },
    {
      type: 'h2',
      id: 'plain',
      text: 'На пальцях',
    },
    {
      type: 'callout',
      tone: 'idea',
      title: 'Лікар-рентгенолог',
      text: 'Досвідчений лікар уже вміє читати знімки. Його не вчать з нуля — показують нові знімки конкретного апарата й кажуть: «ось тут тіні виглядають інакше». Це {{fine-tuning}}. Заморозити {{backbone}} — «не чіпати базові знання, лише навчити розрізняти нове».',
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
          q: 'Чому transfer learning економить дані?',
          a: '{{pretrained}} {{backbone}} уже виділяє {{edge}} й текстури; ми доучуємо лише {{head}} або частину мережі.',
        },
        {
          q: 'Що дає freeze backbone?',
          a: 'Швидке навчання {{head}} на малих даних і менший ризик {{overfitting}}.',
        },
        {
          q: 'Чому при unfreeze беруть малий learning rate?',
          a: 'Щоб не зруйнувати вже навчені ознаки великим кроком.',
        },
        {
          q: 'Як за кривими відрізнити overfitting від underfitting?',
          a: '{{overfitting}}: train ↓, val ↑ або розрив росте. {{underfitting}}: обидві криві високі й не падають.',
        },
        {
          q: 'Що показує confusion matrix для класу «вирва»?',
          a: 'Скільки вирв знайдено правильно (TP), скільки пропущено (FN) і скільки фону хибно названо вирвою (FP).',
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
        'PyTorch transfer learning tutorial — [pytorch.org/tutorials](https://pytorch.org/tutorials/beginner/transfer_learning_tutorial.html).',
        'torchvision ResNet — [pytorch.org/vision](https://pytorch.org/vision/stable/models.html).',
        'Beetroot Academy, заняття 4 «Transfer learning на практиці».',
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
      text: '`work/04-transfer/`: скрипт навчання, криві train/val, confusion matrix, таблиця `freeze | unfreeze` і висновок про domain gap.',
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
      text: 'Мета — {{tile-classification}}: донавчити ResNet18 розрізняти плитки `crater/` і `background/`, порівняти freeze та unfreeze і порахувати метрики.',
    },
    {
      type: 'h2',
      id: 'prep',
      text: 'Передумови',
    },
    {
      type: 'ul',
      items: [
        '`torch`, `torchvision`, `matplotlib`, `pillow`.',
        '200–300 {{tile}} у `data/tiles/crater/` і `data/tiles/background/`.',
        'Стартовий ноутбук — `work/04-transfer/lesson-04-starter.ipynb`. Якщо власних плиток ще немає, він згенерує 150 + 150 синтетичних (seed = 42), а справжні 10 плиток із занять 01–02 використає для перевірки {{domain-gap}}.',
        'Є YOLO-експорт із Roboflow? Сконвертуйте його в класифікаційні плитки: `python import_roboflow.py --src <export.zip>` — ноутбук автоматично перейде на реальні дані з split-ами train/valid/test.',
        'GPU бажано, але маленький ResNet18 тренується й на CPU.',
      ],
    },
    {
      type: 'h2',
      id: 'steps',
      text: 'Покроково',
    },
    {
      type: 'h3',
      text: '1. Трансформації й дані',
    },
    {
      type: 'code',
      lang: 'python',
      code: `from torchvision import datasets, transforms
from torch.utils.data import DataLoader, random_split

train_tf = transforms.Compose([
    transforms.Resize((224,224)),
    transforms.RandomHorizontalFlip(),
    transforms.RandomVerticalFlip(),
    transforms.RandomRotation(15),
    transforms.ColorJitter(brightness=0.15),
    transforms.ToTensor(),
    transforms.Normalize([0.485,0.456,0.406], [0.229,0.224,0.225]),
])
val_tf = transforms.Compose([
    transforms.Resize((224,224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485,0.456,0.406], [0.229,0.224,0.225]),
])
ds = datasets.ImageFolder("data/tiles", transform=train_tf)
tr, va = random_split(ds, [int(.8*len(ds)), len(ds)-int(.8*len(ds))])
tr_dl, va_dl = DataLoader(tr, 16, shuffle=True), DataLoader(va, 16)`,
    },
    {
      type: 'h3',
      text: '2. Завантажте ResNet18 і заморозьте backbone',
    },
    {
      type: 'code',
      lang: 'python',
      code: `import torch, torch.nn as nn
from torchvision import models

model = models.resnet18(weights=models.ResNet18_Weights.DEFAULT)
for p in model.parameters():
    p.requires_grad = False
model.fc = nn.Linear(model.fc.in_features, 2)   # нова голова
opt = torch.optim.Adam(model.fc.parameters(), lr=1e-3)`,
    },
    {
      type: 'h3',
      text: '3. Тренувальний цикл',
    },
    {
      type: 'code',
      lang: 'python',
      code: `lossf = nn.CrossEntropyLoss()
for epoch in range(5):
    model.train()
    for x, y in tr_dl:
        opt.zero_grad()
        loss = lossf(model(x), y)
        loss.backward()
        opt.step()
    model.eval(); correct = 0
    with torch.no_grad():
        for x, y in va_dl:
            correct += (model(x).argmax(1) == y).sum().item()
    print(epoch, "val_acc", correct / len(va))`,
    },
    {
      type: 'h3',
      text: '4. Розморозьте останній блок',
    },
    {
      type: 'p',
      text: 'Розморозьте `model.layer4` і повторіть навчання з меншим `lr` (`1e-4`). Порівняйте {{learning-curve}} і val accuracy з режимом freeze.',
    },
    {
      type: 'h3',
      text: '5. Confusion matrix і метрики',
    },
    {
      type: 'code',
      lang: 'python',
      code: `preds, labels = [], []
model.eval()
with torch.no_grad():
    for x, y in va_dl:
        preds += model(x).argmax(1).tolist()
        labels += y.tolist()

cm = torch.zeros(2,2, dtype=torch.int)
for t, p in zip(labels, preds):
    cm[t, p] += 1
precision = cm.diag() / cm.sum(0).clamp(min=1)
recall = cm.diag() / cm.sum(1).clamp(min=1)
f1 = 2*precision*recall / (precision+recall).clamp(min=1e-9)
print(cm); print("P", precision, "R", recall, "F1", f1)`,
    },
    {
      type: 'h3',
      text: '6. Порівняйте з CNN із заняття 3',
    },
    {
      type: 'p',
      text: 'Запишіть у таблицю: модель, val accuracy, {{recall}} класу `crater`, час на епоху. Зробіть висновок, чи виправдовує ResNet18 складність на вашому обсязі даних.',
    },
    {
      type: 'h2',
      id: 'checklist',
      text: 'Чекліст',
    },
    {
      type: 'checklist',
      items: [
        'Дані завантажуються через ImageFolder.',
        'ResNet18 з новою головою навчений у режимі freeze.',
        'Виконано unfreeze і порівняно метрики.',
        'Побудовано криві train/val.',
        'Пораховано confusion matrix, P/R/F1.',
        'Є порівняння з CNN із заняття 3.',
      ],
    },
    {
      type: 'h2',
      id: 'deliver',
      text: 'Що здати',
    },
    {
      type: 'p',
      text: '`work/04-transfer/`: скрипт, криві, confusion matrix, таблиця режимів і висновок про {{domain-gap}}.',
    },
    {
      type: 'h2',
      id: 'success',
      text: 'Критерії успіху',
    },
    {
      type: 'ul',
      items: [
        'Пояснюєте, що таке {{pretrained}} і навіщо замінювати {{head}}.',
        'Розумієте різницю {{feature-extraction}} і {{fine-tuning}}.',
        'Можете прочитати {{confusion-matrix}} і назвати ціну FP vs FN для вирв.',
      ],
    },
  ],
}
