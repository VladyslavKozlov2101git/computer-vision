# Заняття 02 — робоча тека

Практика до заняття «Краї, морфологія та контури».

```
02-contours/
├── lesson-02-starter.ipynb   # стартовий ноутбук
├── data/tiles/{crater,background}/   # ті самі плитки, що в занятті 01
└── out/                      # створюється ноутбуком
```

Ноутбук запускайте з цієї теки. Дані й результати не комітяться (див. `.gitignore`).

Пайплайн: gray → GaussianBlur → Canny → morphology (close, open) → findContours → bbox → count.
