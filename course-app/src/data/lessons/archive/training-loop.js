export default {
  number: '01',
  slug: 'pytorch-training-loop',
  title: 'Тренувальний цикл PyTorch',
  subtitle: 'Як насправді вчиться модель: forward → loss → backward → step',
  eyebrow: 'Заняття 01',
  time: '45 хв теорії · 90 хв практики',
  source: 'personal-course/01-pytorch-training-loop',
  tags: ['PyTorch', 'CNN', 'autograd'],
  result:
    'Ви розумієте forward → loss → backward → step і можете навчити просту CNN на своїх плитках самостійно.',
  theory: [
    {
      type: 'h2',
      id: 'meta',
      num: '01',
      text: 'Мета й зв’язок із дисертацією',
    },
    {
      type: 'p',
      text: 'Ви донавчали модель у hosted-Roboflow: натиснули «Train», отримали версію `/15`. Це працює, але ви не бачите, що всередині, не можете змінити {{loss}}, {{learning-rate}} чи зробити QAT.',
    },
    {
      type: 'p',
      text: 'Заняття дає власний цикл навчання, щоб перейти на відтворюване локальне тренування й керувати кожним кроком.',
    },
    {
      type: 'callout',
      tone: 'goal',
      title: 'Результат заняття',
      text: 'Ви розумієте {{forward-pass}} → {{loss}} → {{backward}} → {{step}} і можете навчити просту {{cnn}} на своїх плитках самостійно.',
    },
    {
      type: 'h2',
      id: 'tensors',
      num: '02',
      text: 'Тензори й автоградієнт',
    },
    {
      type: 'p',
      text: 'Модель — це функція з параметрами. PyTorch зберігає, як обчислювався вихід, і вміє автоматично рахувати похідні ({{autograd}}). {{backward}} заповнює `.grad` кожного параметра.',
    },
    {
      type: 'h2',
      id: 'loop',
      num: '03',
      text: 'Цикл навчання — п’ять кроків',
    },
    {
      type: 'p',
      text: 'Кожен крок має одну роботу. Пропустиш один — навчання ламається.',
    },
    {
      type: 'ol',
      items: [
        '**Forward** — прогнати {{batch}} через модель і отримати передбачення.',
        '**Loss** — порівняти передбачення з істиною через {{cross-entropy}} (або складніший лосс детекції).',
        '**`optimizer.zero_grad()`** — обнулити старі {{gradient}}.',
        '**`loss.backward()`** — порахувати нові градієнти.',
        '**`optimizer.step()`** — зсунути параметри на {{learning-rate}} у напрямку, протилежному градієнту.',
      ],
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'Детекція ≠ класифікація',
      text: 'Для YOLO лосс складніший: класифікація + регресія рамок + {{objectness}}. Ultralytics ховає його за `model.train()`, але принцип той самий.',
    },
    {
      type: 'h2',
      id: 'plain',
      num: '04',
      text: 'На пальцях',
    },
    {
      type: 'callout',
      tone: 'idea',
      title: 'Учень і зошит',
      text: '**Forward** — учень дав відповідь. **Loss** — вчитель перевірив і сказав, наскільки далеко від істини. **Backward** — учень зрозумів, у який бік помилився. **Step** — учень трохи поправив свій спосіб думати. **Epoch** — учень пройшов усі задачі зошита один раз. Повторюючи, він вчиться — саме це робить `optimizer.step()` тисячі разів.',
    },
    {
      type: 'h2',
      id: 'modes',
      num: '05',
      text: 'Режими, пристрій і збереження',
    },
    {
      type: 'ul',
      items: [
        '`model.train()` / `model.eval()` — вмикає/вимикає Dropout і BatchNorm-поведінку. Для валідації — лише `eval()`.',
        '`device = "cuda" if torch.cuda.is_available() else "cpu"`; модель і дані — на одному {{device}}.',
        '`with torch.no_grad():` — для валідації та {{inference}} (швидше, менше пам’яті).',
        '`torch.save(model.state_dict(), "w.pt")` — зберегти {{state-dict}}; `load_state_dict` — відновити.',
      ],
    },
    {
      type: 'h2',
      id: 'quiz',
      num: '06',
      text: 'Перевірка розуміння',
    },
    {
      type: 'quiz',
      items: [
        {
          q: 'Навіщо `optimizer.zero_grad()` на кожному кроці?',
          a: 'Інакше {{gradient}} **накопичуються** з попередніх кроків, і крок {{optimizer}} стає неправильним.',
        },
        {
          q: 'Чим `model.eval()` відрізняється від `model.train()`?',
          a: '`train()` вмикає Dropout і тренувальну статистику BatchNorm; `eval()` їх вимикає й використовує накопичену статистику — це потрібно для коректної валідації.',
        },
        {
          q: 'Що робить `loss.backward()`?',
          a: 'Обчислює {{gradient}} лосса за параметрами (backprop) і записує їх у `.grad`.',
        },
        {
          q: 'Чому дані й модель мають бути на одному device?',
          a: 'Тензори різних {{device}} не можна складати чи множити — буде помилка; усі обчислення мають бути в одній пам’яті.',
        },
        {
          q: 'Що станеться, якщо забути `opt.step()`?',
          a: 'Параметри не оновляться — модель не вчитиметься, хоч {{gradient}} й пораховані.',
        },
      ],
    },
    {
      type: 'h2',
      id: 'sources',
      num: '07',
      text: 'Джерела',
    },
    {
      type: 'ul',
      items: [
        'PyTorch Tutorials — [pytorch.org/tutorials](https://pytorch.org/tutorials/)',
        'PyTorch autograd — [документація](https://pytorch.org/docs/stable/autograd.html)',
        'Ultralytics Train mode — [docs.ultralytics.com](https://docs.ultralytics.com/modes/train/)',
      ],
    },
    {
      type: 'h2',
      id: 'artifact',
      num: '08',
      text: 'Артефакт заняття',
    },
    {
      type: 'callout',
      tone: 'note',
      title: 'Що здати',
      text: 'Тека `work/01-training-loop/`: скрипт навчання, крива loss, збережені ваги й короткий висновок «як {{learning-rate}} вплинув на криву».',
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
      text: 'Своїми руками написати цикл навчання {{cnn}} і побачити, як `loss → backward → step` змінює ваги.',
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
        'Python + `torch`, `torchvision`, `matplotlib`, `pillow`.',
        '200–300 {{tile}} у `data/tiles/crater/` і `data/tiles/background/` (з ваших кропів вирв і фону).',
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
      text: '1. Підготуйте дані',
    },
    {
      type: 'code',
      lang: 'powershell',
      code: 'New-Item -ItemType Directory -Force data\\tiles\\crater, data\\tiles\\background | Out-Null',
    },
    {
      type: 'h3',
      text: '2. Створіть `train.py` (мінімальний цикл)',
    },
    {
      type: 'code',
      lang: 'python',
      code: `import torch, torch.nn as nn
from torch.utils.data import DataLoader
from torchvision import datasets, transforms

tf = transforms.Compose([
    transforms.Resize((128,128)),
    transforms.ToTensor(),
    transforms.Normalize([0.5]*3, [0.5]*3),
])
ds = datasets.ImageFolder("data/tiles", transform=tf)
tr, va = torch.utils.data.random_split(ds, [int(.8*len(ds)), len(ds)-int(.8*len(ds))])
tr_dl = DataLoader(tr, batch_size=32, shuffle=True)
va_dl = DataLoader(va, batch_size=32)

device = "cuda" if torch.cuda.is_available() else "cpu"
model = nn.Sequential(
    nn.Conv2d(3,16,3,padding=1), nn.ReLU(), nn.MaxPool2d(2),
    nn.Conv2d(16,32,3,padding=1), nn.ReLU(), nn.MaxPool2d(2),
    nn.Flatten(), nn.Linear(32*32*32,2)).to(device)
opt = torch.optim.Adam(model.parameters(), lr=1e-3)
lossf = nn.CrossEntropyLoss()

for epoch in range(10):
    model.train()
    for x,y in tr_dl:
        x,y = x.to(device), y.to(device)
        opt.zero_grad(); loss = lossf(model(x),y); loss.backward(); opt.step()
    model.eval(); correct=0
    with torch.no_grad():
        for x,y in va_dl:
            x,y = x.to(device), y.to(device)
            correct += (model(x).argmax(1)==y).sum().item()
    print(epoch, "val_acc", correct/len(va))
torch.save(model.state_dict(), "model.pt")`,
    },
    {
      type: 'h3',
      text: '3. Запустіть і перевірте',
    },
    {
      type: 'p',
      text: 'Переконайтеся, що {{loss}} падає, а `val_acc` росте. Валідація має йти під `model.eval()` і `torch.no_grad()`.',
    },
    {
      type: 'h3',
      text: '4. Поекспериментуйте',
    },
    {
      type: 'ul',
      items: [
        'Змініть `lr` на `1e-1` і `1e-4` — порівняйте криві {{loss}}.',
        'Додайте збереження історії loss/acc у `history.csv`.',
        'Збережіть і завантажте {{state-dict}} — переконайтеся, що передбачення збігаються.',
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
        'Дані розкладені по двох класах.',
        'Цикл навчання працює, `val_acc` > 0.7.',
        'Є валідація під `model.eval()` + `torch.no_grad()`.',
        'Ваги збережено й успішно завантажено.',
        'Порівняно 3 значення `lr`.',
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
      text: '`work/01-training-loop/`: `train.py`, `history.csv`, графік loss/acc, короткий висновок «як {{learning-rate}} вплинув на криву».',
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
        'Розумієте, навіщо кожен із п’яти кроків циклу.',
        'Можете пояснити, чому без `zero_grad()` навчання ламається.',
      ],
    },
  ],
}
