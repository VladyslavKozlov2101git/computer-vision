# Заняття 1. Тренувальний цикл PyTorch: як насправді вчиться модель

> Мета часу: ~45 хв теорії + ~90 хв практики. Джерела — в кінці.

## 1. Мета й зв'язок із дисертацією

Ви донавчали модель у **hosted-Roboflow**: натиснули «Train», отримали версію `/15`. Це працює, але ви не бачите, що всередині, не можете змінити лосс, швидкість навчання чи зробити QAT. Заняття дає **власний цикл навчання**, щоб перейти на відтворюване локальне тренування.

**Результат:** ви розумієте `loss → backward → step` і можете навчити просту CNN на своїх плитках самостійно.

## 2. Теорія

### 2.1 Тензори й автоградієнт
Модель — це функція з параметрами. PyTorch зберігає, як обчислювався вихід, і вміє автоматично порахувати похідні (`autograd`). `loss.backward()` заповнює `.grad` кожного параметра.

### 2.2 Тренувальний цикл — п'ять кроків
1. **forward** — прогнати батч через модель, отримати передбачення;
2. **loss** — порівняти з істиною (напр. CrossEntropy / box+class loss);
3. **`optimizer.zero_grad()`** — обнулити старі градієнти;
4. **`loss.backward()`** — порахувати нові градієнти;
5. **`optimizer.step()`** — зсунути параметри.

### 2.3 Режими й пристрій
- `model.train()` / `model.eval()` — вмикає/вимикає Dropout і BatchNorm-поведінку.
- `device = "cuda" if torch.cuda.is_available() else "cpu"`; **модель і дані — на одному пристрої**.
- `with torch.no_grad():` — для валідації/інференсу (швидше, менше пам'яті).

### 2.4 Збереження
- `torch.save(model.state_dict(), "w.pt")` — лише ваги (рекомендовано);
- `model.load_state_dict(torch.load("w.pt"))` — відновити.

> Для детекції YOLO лосс складніший (класифікація + регресія рамок + objectness). Ultralytics ховає його за `model.train()`, але принцип той самий.

## 3. Просте пояснення «на пальцях»

Уявіть учня, який розв'язує задачі. **Forward** — учень дав відповідь. **Loss** — вчитель перевірив і сказав, наскільки далеко від істини. **Backward** — учень зрозумів, у який бік помилився. **Step** — учень трохи поправив свій спосіб думати. **Epoch** — учень пройшов усі задачі зошита один раз. Повторюючи, він вчиться — саме це робить `optimizer.step()` тисячі разів.

## 4. Практика на ваших даних

Скопіюйте 200–300 плиток вирв/фону у дві папки (`crater/`, `background/`). Це вже бінарна класифікація — достатньо, щоб відчути цикл.

```python
import torch, torch.nn as nn
from torch.utils.data import DataLoader
from torchvision import datasets, transforms

tf = transforms.Compose([
    transforms.Resize((128, 128)),
    transforms.ToTensor(),
    transforms.Normalize([0.5]*3, [0.5]*3),
])
ds = datasets.ImageFolder("data/tiles", transform=tf)      # crater/ + background/
dl = DataLoader(ds, batch_size=32, shuffle=True)

model = nn.Sequential(
    nn.Conv2d(3, 16, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
    nn.Conv2d(16, 32, 3, padding=1), nn.ReLU(), nn.MaxPool2d(2),
    nn.Flatten(), nn.Linear(32*32*32, 2),
).to("cuda" if torch.cuda.is_available() else "cpu")

opt = torch.optim.Adam(model.parameters(), lr=1e-3)
lossf = nn.CrossEntropyLoss()
device = next(model.parameters()).device

for epoch in range(10):
    model.train()
    for x, y in dl:
        x, y = x.to(device), y.to(device)
        opt.zero_grad()
        loss = lossf(model(x), y)
        loss.backward()
        opt.step()
    print(epoch, float(loss))
```

**Завдання:**
1. Прогнати 10 епох; переконатися, що loss падає.
2. Додати валідацію під `model.eval()` і `torch.no_grad()`.
3. Зберегти/завантажити `state_dict`.
4. Порівняти `lr=1e-1` vs `1e-4` за кривою loss.

## 5. Квіз

**1.** Навіщо `optimizer.zero_grad()` на кожному кроці?
**2.** Чим `model.eval()` відрізняється від `model.train()`?
**3.** Що робить `loss.backward()`?
**4.** Чому дані й модель мають бути на одному `device`?
**5.** Що станеться, якщо забути `opt.step()`?

<details><summary>Відповіді</summary>

1. Інакше градієнти **накопичуються** з попередніх кроків, і крок оптимізатора стає неправильним.
2. `train()` вмикає Dropout і тренувальну статистику BatchNorm; `eval()` їх вимикає й використовує накопичену статистику — потрібно для коректної валідації.
3. Обчислює градієнти лосса за параметрами (backprop) і записує їх у `.grad`.
4. Тензори різних пристроїв не можна складати/множити — буде помилка; усі обчислення мають бути в одній пам'яті.
5. Параметри не оновляться — модель не вчитиметься, хоч градієнти й пораховані.

</details>

## 6. Джерела

- PyTorch Tutorials — <https://pytorch.org/tutorials/> (Optimization, Autograd).
- PyTorch `autograd` docs — <https://pytorch.org/docs/stable/autograd.html>.
- Redmon et al. *YOLO*, 2016. arXiv:1506.02640 (мотивація one-stage).

## 7. Артефакт

Тека `work/01-training-loop/` з: скриптом навчання, кривою loss (Matplotlib), збереженими вагами, коротким висновком «що змінив і як вплинуло».
