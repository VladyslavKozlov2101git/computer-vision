import base from './archive/training-loop.js'

const intro = [
  {
    type: 'h2',
    id: 'neuron',
    text: 'Що таке нейрон',
  },
  {
    type: 'p',
    text: 'Найпростіший нейрон — це зважена сума входів плюс зсув: `z = w₁x₁ + w₂x₂ + … + b`. Далі {{activation}} перетворює `z` на вихід. У класифікації вихід — це оцінка класу.',
  },
  {
    type: 'ul',
    items: [
      '**{{weight}}** — наскільки важлива ознака. Саме їх модель і вчить.',
      '**Bias** — зсув, що дозволяє зсунути межу рішення.',
      '**{{activation}}** — нелінійність (ReLU, sigmoid). Без неї кілька шарів згортаються в один лінійний.',
      '**{{classification}}** — задача «вирва / фон» для плитки.',
    ],
  },
  {
    type: 'code',
    lang: 'python',
    code: `import torch

# три ознаки плитки: яскравість, контраст, частка країв
x = torch.tensor([0.9, 0.4, 0.2])
w = torch.tensor([1.2, -0.7, 0.3], requires_grad=True)
b = torch.tensor(0.0, requires_grad=True)

logit = (x * w).sum() + b
loss = (logit - 1.0) ** 2      # хочемо logit ≈ 1 (клас "вирва")
loss.backward()
print(w.grad, b.grad)`,
  },
  {
    type: 'h2',
    id: 'gradient-descent',
    text: 'Loss і градієнтний спуск',
  },
  {
    type: 'p',
    text: '{{loss}} показує, наскільки передбачення далеке від істини. {{gradient}} показує, у який бік змінити кожну {{weight}}, щоб loss зростав. {{gradient-descent}} робить крок у протилежний бік із розміром {{learning-rate}}.',
  },
  {
    type: 'callout',
    tone: 'idea',
    title: 'Спуск із гори',
    text: 'Ви стоїте на схилі й хочете в долину. Градієнт показує, де схил іде вгору; ви крокуєте вниз. {{learning-rate}} — довжина кроку: замалий — повзете, завеликий — перестрибуєте долину.',
  },
  {
    type: 'p',
    text: 'У PyTorch градієнти рахує {{autograd}}. Ви викликаєте `loss.backward()`, а {{optimizer}} застосовує їх через `step()`. Це і є серце тренувального циклу.',
  },
  {
    type: 'h2',
    id: 'cnn',
    text: 'CNN: convolution → activation → pooling → head',
  },
  {
    type: 'p',
    text: '{{cnn}} — це послідовність шарів, які вчаться бачити локальні патерни. {{convolution}} з {{kernel}} виділяє {{edge}} й текстури, {{activation}} додає нелінійність, {{pooling}} зменшує роздільність, а {{head}} робить фінальне передбачення.',
  },
  {
    type: 'p',
    text: 'Кожен згортковий шар повертає набір {{feature-map}} — «карт», де кожна реагує на свій патерн. На відміну від повнозв’язної мережі, CNN використовує спільні ваги, тому добре працює на зображеннях.',
  },
  {
    type: 'p',
    text: 'Далі буде власне цикл навчання: forward → loss → backward → step. Ви побачите, як ці п’ять кроків змінюють ваги на ваших плитках.',
  },
]

const baseQuiz = base.theory.find((block) => block.type === 'quiz')
const quizIndex = base.theory.findIndex((block) => block.type === 'quiz')
const tensorsIndex = base.theory.findIndex((block) => block.id === 'tensors')
const enrichedQuiz = {
  ...baseQuiz,
  items: [
    ...baseQuiz.items,
    {
      q: 'Що таке градієнтний спуск?',
      a: 'Ітеративне оновлення {{weight}} у напрямку, протилежному {{gradient}}, із кроком {{learning-rate}}. Мета — зменшити {{loss}}.',
    },
    {
      q: 'Навіщо в CNN потрібна активація?',
      a: 'Без нелінійності кілька шарів згорнулися б в один лінійний перетворювач, і мережа не змогла б вчити складні межі.',
    },
  ],
}

const warmup = [
  {
    type: 'h2',
    id: 'warmup',
    text: '0. Розминка: один нейрон',
  },
  {
    type: 'p',
    text: 'Перш ніж будувати CNN, переконайтеся, що розумієте один нейрон. Запустіть код із теорії, подивіться на `.grad` і змініть `w` вручну: `w = w - 0.1 * w.grad`. Loss має зменшитися.',
  },
  {
    type: 'code',
    lang: 'python',
    code: `with torch.no_grad():
    w -= 0.1 * w.grad
    b -= 0.1 * b.grad

logit = (x * w).sum() + b
print("new loss", float((logit - 1.0) ** 2))`,
  },
]

export default {
  ...base,
  number: '03',
  slug: 'neural-nets-from-zero',
  title: 'Нейромережі з нуля: нейрон, loss і тренувальний цикл',
  subtitle: 'Від одного нейрона до CNN: forward → loss → backward → step',
  eyebrow: 'Заняття 03',
  time: '55 хв теорії · 90 хв практики',
  source: 'Beetroot Academy, заняття 3 · personal-course/01',
  tags: ['PyTorch', 'CNN', 'autograd'],
  result:
    'Ви розумієте forward → loss → backward → step і можете навчити просту CNN на своїх плитках самостійно.',
  theory: [
    ...base.theory.slice(0, tensorsIndex),
    ...intro,
    ...base.theory.slice(tensorsIndex, quizIndex),
    enrichedQuiz,
    ...base.theory.slice(quizIndex + 1),
  ],
  practice: [
    ...base.practice.slice(0, 4),
    ...warmup,
    ...base.practice.slice(4),
  ],
}
