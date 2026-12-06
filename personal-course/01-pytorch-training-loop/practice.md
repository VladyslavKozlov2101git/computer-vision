# Практика 1. Тренувальний цикл PyTorch

> Теорія: [theory.md](theory.md)

## Мета
Своїми руками написати цикл навчання CNN і побачити, як `loss → backward → step` змінює ваги.

## Передумови
- Python + `torch`, `torchvision`, `matplotlib`, `pillow`.
- 200–300 плиток, розкладені у `data/tiles/crater/` і `data/tiles/background/` (з ваших кропів вирв і фону).

## Покроково

1. Підготуйте дані:
```powershell
New-Item -ItemType Directory -Force data\tiles\crater, data\tiles\background | Out-Null
```

2. Створіть `train.py` (мінімальний цикл):
```python
import torch, torch.nn as nn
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
torch.save(model.state_dict(), "model.pt")
```

3. Запустіть і переконайтеся, що loss падає, а `val_acc` росте.
4. Змініть `lr` на `1e-1` і `1e-4` — порівняйте криві.
5. Додайте збереження історії loss/acc у `history.csv`.

## Чекліст
- [ ] Дані розкладені по двох класах.
- [ ] Цикл навчання працює, `val_acc` > 0.7.
- [ ] Є валідація під `model.eval()` + `torch.no_grad()`.
- [ ] Ваги збережено й успішно завантажено.
- [ ] Порівняно 3 значення `lr`.

## Що здати
`work/01-training-loop/`: `train.py`, `history.csv`, графік loss/acc, короткий висновок «як lr вплинув на криву».

## Критерії успіху
- Розумієте, навіщо кожен із п'яти кроків циклу.
- Можете пояснити, чому без `zero_grad()` навчання ламається.
