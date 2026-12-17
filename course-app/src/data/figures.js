// Схеми до уроків. Кожна схема — inline SVG; кольори беруться з теми через класи c-*
// (див. .figure у style.css). Числа на рисунках рахуються тут же, щоб не розходились із текстом.
// Вставка: lessons/index.js кладе фігуру в кінець секції `after` уроку `lesson`.

const LH = 17
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')

const svg = (h, body, w = 720) =>
  `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`

// текст; '\n' — новий рядок, y — вертикальний центр блоку
const T = (x, y, s, cls = '', anchor = 'middle') => {
  const lines = String(s).split('\n')
  const y0 = y - ((lines.length - 1) * LH) / 2
  const spans = lines
    .map((l, i) => `<tspan x="${x}" ${i ? `dy="${LH}"` : `y="${y0}"`}>${esc(l)}</tspan>`)
    .join('')
  return `<text class="${cls}" text-anchor="${anchor}" dominant-baseline="central">${spans}</text>`
}

const R = (x, y, w, h, c = 'k', rx = 10, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" class="sh c-${c}" ${extra}/>`

const B = (x, y, w, h, label, c = 'k') => R(x, y, w, h, c) + T(x + w / 2, y + h / 2, label)

const A = (x1, y1, x2, y2, c = 'k', dash = false) => {
  const a = Math.atan2(y2 - y1, x2 - x1)
  const [ca, sa] = [Math.cos(a), Math.sin(a)]
  const p = (k, s) => `${(x2 - k * ca + s * sa).toFixed(1)},${(y2 - k * sa - s * ca).toFixed(1)}`
  return (
    `<line x1="${x1}" y1="${y1}" x2="${(x2 - 7 * ca).toFixed(1)}" y2="${(y2 - 7 * sa).toFixed(1)}" class="ln c-${c}" ${dash ? 'stroke-dasharray="5 4"' : ''}/>` +
    `<polygon points="${x2},${y2} ${p(10, 5)} ${p(10, -5)}" class="hd c-${c}"/>`
  )
}

const P = (pts, c = 'k', extra = '') =>
  `<polyline points="${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}" class="ln c-${c}" ${extra}/>`

const grid = (x, y, rows, cols, cell, fill) => {
  let out = ''
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++)
      out += `<rect x="${x + c * cell}" y="${y + r * cell}" width="${cell}" height="${cell}" ${fill(r, c)}/>`
  return out
}

// ряд блоків зі стрілками
const flow = (y, h, items, { x = 20, w = 720 - 40, gap = 22 } = {}) => {
  const bw = (w - gap * (items.length - 1)) / items.length
  return items
    .map(([label, c], i) => {
      const bx = x + i * (bw + gap)
      return B(bx, y, bw, h, label, c) + (i ? A(bx - gap + 2, y + h / 2, bx - 2, y + h / 2) : '')
    })
    .join('')
}

// цикл блоків по еліпсу
const cycle = (cx, cy, rx, ry, items, bw = 150, bh = 52) => {
  const pos = items.map((_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / items.length
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]
  })
  const edge = ([x1, y1], [x2, y2]) => {
    // точка на межі прямокутника (x1,y1) у напрямку (x2,y2)
    const dx = x2 - x1, dy = y2 - y1
    const k = Math.min(bw / 2 / Math.abs(dx || 1e-9), bh / 2 / Math.abs(dy || 1e-9))
    return [x1 + dx * k, y1 + dy * k]
  }
  let out = ''
  pos.forEach((p, i) => {
    const q = pos[(i + 1) % pos.length]
    const [ax, ay] = edge(p, q)
    const [bx, by] = edge(q, p)
    out += A(ax + (bx - ax) * 0.08, ay + (by - ay) * 0.08, bx - (bx - ax) * 0.08, by - (by - ay) * 0.08, 'a')
  })
  items.forEach(([label, c], i) => (out += B(pos[i][0] - bw / 2, pos[i][1] - bh / 2, bw, bh, label, c)))
  return out
}

const gauss = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s))

const hist = (x0, base, width, peak, mean, sd, c, bins = 32) => {
  const bw = width / bins
  let out = ''
  for (let i = 0; i < bins; i++) {
    const h = peak * gauss(i + 0.5, mean, sd)
    if (h > 0.8) out += `<rect x="${(x0 + i * bw + 0.5).toFixed(1)}" y="${(base - h).toFixed(1)}" width="${(bw - 1).toFixed(1)}" height="${h.toFixed(1)}" class="sh c-${c}" stroke-width="0.6"/>`
  }
  return out
}

const iou = (a, b) => {
  const ix = Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0]))
  const iy = Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]))
  const i = ix * iy
  return i / (a[2] * a[3] + b[2] * b[3] - i)
}

const f2 = (v) => v.toFixed(2).replace('.', ',')

/* ---------------- 01 ---------------- */

function arrayFig() {
  const ch = [
    ['B', 40, 30, '#d6e3f5', '#3463a8'],
    ['G', 58, 48, '#d5ecd9', '#2f8a4a'],
    ['R', 76, 66, '#f3d3cc', '#b4472f'],
  ]
  let out = ''
  for (const [n, x, y, f, s] of ch) {
    out += grid(x, y, 5, 5, 24, () => `fill="${f}" stroke="${s}" stroke-width="0.8"`)
    out += `<text x="${x + 128}" y="${y + 10}" class="b" style="fill:${s}">${n}</text>`
  }
  out += A(76, 210, 196, 210) + A(196, 210, 76, 210) + T(136, 226, 'W — ширина', 'sm')
  out += A(226, 66, 226, 186) + A(226, 186, 226, 66) + T(236, 126, 'H', 'sm', 'start')
  out += T(40, 14, 'C = 3 канали', 'sm', 'start')
  out += `<rect x="172" y="162" width="24" height="24" fill="none" class="ln c-m" stroke-width="3"/>`
  out += A(200, 174, 318, 150, 'm', true) + T(262, 150, 'зум', 'sm')

  const v = [
    [34, 41, 60, 88],
    [39, 72, 140, 180],
    [55, 130, 210, 236],
    [80, 170, 240, 255],
  ]
  const gx = 330, gy = 40, cs = 44
  out += grid(gx, gy, 4, 4, cs, (r, c) => `fill="rgb(${v[r][c]},${v[r][c]},${v[r][c]})" stroke="#c1ced1" stroke-width="0.8"`)
  v.forEach((row, r) =>
    row.forEach((val, c) => {
      out += `<text x="${gx + c * cs + cs / 2}" y="${gy + r * cs + cs / 2}" text-anchor="middle" dominant-baseline="central" class="mono" style="fill:${val < 128 ? '#fff' : '#111a1d'}">${val}</text>`
    }),
  )
  out += T(gx + 88, 226, 'фрагмент grayscale, uint8: 0 … 255', 'sm')
  const notes = ['img.shape  → (H, W, 3)', 'img.dtype  → uint8', 'img[y, x]  → [R, G, B]', '', 'x / 255.0  → float32 0…1', 'саме це їсть модель']
  notes.forEach((n, i) => (out += T(540, 60 + i * 24, n, i < 5 ? 'mono' : 'sm', 'start')))
  return svg(240, out)
}

function histogramFig() {
  const base = 170
  let out = `<defs><linearGradient id="fg-gray"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient></defs>`
  const panel = (x0, title, mean, sd, c) => {
    let o = T(x0 + 150, 22, title, 'b')
    o += hist(x0, base, 300, (120 * 2.4) / sd, mean, sd, c)
    o += `<line x1="${x0}" y1="${base}" x2="${x0 + 300}" y2="${base}" class="ln c-k" stroke-width="1"/>`
    o += `<rect x="${x0}" y="${base + 6}" width="300" height="8" rx="2" fill="url(#fg-gray)"/>`
    o += T(x0, base + 28, '0', 'sm') + T(x0 + 300, base + 28, '255', 'sm')
    return o
  }
  const mean = 10, sd = 2.4, bw = 300 / 32
  out += panel(30, 'До: усе в темному вузькому діапазоні', mean, sd, 'k')
  const lo = 30 + (mean - 2.05 * sd) * bw, hi = 30 + (mean + 2.05 * sd) * bw
  for (const [x, l] of [[lo, 'p2'], [hi, 'p98']]) {
    out += `<line x1="${x}" y1="44" x2="${x}" y2="${base}" class="ln c-m" stroke-dasharray="4 3"/>` + T(x, 38, l, 'sm c c-m')
  }
  out += A(345, 105, 385, 105, 'm') + T(365, 85, 'розтяг', 'sm')
  out += panel(400, 'Після: p2 → 0, p98 → 255', 16, 6.2, 'a')
  return svg(215, out)
}

function convolutionFig() {
  const img = [
    [1, 2, 2, 3, 2, 1],
    [2, 2, 3, 8, 3, 2],
    [2, 3, 9, 9, 8, 2],
    [3, 8, 9, 9, 9, 3],
    [2, 3, 8, 9, 3, 2],
    [1, 2, 3, 3, 2, 1],
  ]
  const k = [
    [-1, -1, -1],
    [-1, 8, -1],
    [-1, -1, -1],
  ]
  const out4 = [...Array(4)].map((_, y) =>
    [...Array(4)].map((_, x) => {
      let s = 0
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s += img[y + i][x + j] * k[i][j]
      return s
    }),
  )
  const cs = 34, wy = 1, wx = 1
  let o = ''
  const nums = (x0, y0, m, hl) =>
    m
      .map((row, r) =>
        row
          .map(
            (v, c) =>
              `<rect x="${x0 + c * cs}" y="${y0 + r * cs}" width="${cs}" height="${cs}" class="sh ${hl(r, c) ? 'c-m' : 'c-g'}" stroke-width="0.8"/>` +
              `<text x="${x0 + c * cs + cs / 2}" y="${y0 + r * cs + cs / 2}" text-anchor="middle" dominant-baseline="central" class="mono">${v}</text>`,
          )
          .join(''),
      )
      .join('')
  o += T(122, 22, 'Вхід 6×6', 'b') + nums(20, 40, img, (r, c) => r >= wy && r < wy + 3 && c >= wx && c < wx + 3)
  o += `<rect x="${20 + wx * cs}" y="${40 + wy * cs}" width="${cs * 3}" height="${cs * 3}" fill="none" class="ln c-m" stroke-width="3"/>`
  o += T(246, 142, '×', 'b')
  o += T(323, 56, 'Ядро 3×3', 'b') + nums(272, 74, k, () => false)
  o += T(408, 142, '=', 'b')
  o += T(498, 39, 'Вихід 4×4', 'b') + nums(430, 57, out4, (r, c) => r === wy && c === wx)
  const s = out4[wy][wx]
  o += T(360, 272, `одна позиція: Σ(вікно × ядро) = ${s}  →  одна клітинка виходу; потім вікно зсувається на 1`, 'sm')
  ;['вікно ковзає', 'по всьому входу', '', '6×6 → 4×4', '(без padding)', '', 'nn.Conv2d робить', 'те саме, але ядро', 'вчиться з даних'].forEach(
    (t, i) => (o += T(590, 66 + i * 19, t, i === 3 ? 'mono' : 'sm', 'start')),
  )
  return svg(290, o)
}

/* ---------------- 02 ---------------- */

function cannyFig() {
  let o = flow(20, 70, [
    ['Сіре\nзображення', 'g'],
    ['Gaussian blur\nприбрати шум', 'k'],
    ['Sobel\nградієнти Gx, Gy', 'k'],
    ['NMS\nтонкі краї 1 px', 'k'],
    ['Гістерезис\nlow / high', 'a'],
  ])
  o += T(360, 118, 'гістерезис: градієнт > high → край; < low → ні; між ними → край лише якщо з’єднаний із сильним', 'sm')
  return svg(135, o)
}

// Sobel + поріг проти Canny: два конвеєри й товщина краю на одному профілі яскравості.
// Профіль — розмита сходинка; Sobel = центральна різниця; Canny лишає лише локальний максимум (NMS).
function sobelVsCannyFig() {
  const n = 15
  const I = Array.from({ length: n }, (_, i) => 200 / (1 + Math.exp(-(i - 7) / 1.6)))
  const g = I.map((_, i) => Math.abs((I[Math.min(i + 1, n - 1)] - I[Math.max(i - 1, 0)]) / 2))
  const gmax = Math.max(...g)
  const thr = 0.35 * gmax
  const top = g.indexOf(gmax)
  const sobelKeep = g.map((v) => v > thr)
  const kept = sobelKeep.filter(Boolean).length

  let o = T(20, 22, 'Sobel', 'b', 'start') + flow(8, 42, [
    ['Gray', 'g'],
    ['Gx, Gy\n(ядра 3×3)', 'k'],
    ['сила краю\n√(Gx² + Gy²)', 'k'],
    ['Один\nпоріг', 'k'],
  ], { x: 100, w: 600, gap: 22 })
  o += T(20, 82, 'Canny', 'b', 'start') + flow(68, 42, [
    ['Gray', 'g'],
    ['Gaussian\nblur', 'k'],
    ['Sobel\nGx, Gy', 'k'],
    ['NMS', 'a'],
    ['Гістерезис\nlow / high', 'a'],
  ], { x: 100, w: 600, gap: 22 })

  const base = 250, hs = 80 / gmax, bw = 20
  const chart = (x0, keepFn, title, cap) => {
    let c = T(x0 + (n * bw) / 2, 134, title, 'b')
    g.forEach((v, i) => {
      const h = v * hs
      const on = keepFn(i)
      c += `<rect x="${x0 + i * bw + 1}" y="${(base - h).toFixed(1)}" width="${bw - 2}" height="${h.toFixed(1)}" class="sh c-${on ? 'a' : 'k'}" stroke-width="0.6" ${on ? '' : 'opacity="0.45"'}/>`
    })
    c += `<line x1="${x0}" y1="${base}" x2="${x0 + n * bw}" y2="${base}" class="ln c-k"/>`
    c += T(x0 + (n * bw) / 2, base + 22, cap, 'sm')
    return c
  }
  o += chart(30, (i) => sobelKeep[i], 'Sobel + поріг', `краєм стали ${kept} піксел${kept < 5 ? 'і' : 'ів'} поспіль: товстий край`)
  o += chart(390, (i) => i === top, 'Canny (після NMS)', 'краєм лишився 1 піксель: тонка лінія')
  const ty = base - thr * hs
  o += `<line x1="30" y1="${ty.toFixed(1)}" x2="${30 + n * bw}" y2="${ty.toFixed(1)}" class="ln c-m" stroke-dasharray="5 4"/>`
  o += T(30 + n * bw, ty - 8, 'поріг', 'sm', 'end')
  return svg(300, o)
}

function morphologyFig() {
  const src = [
    '.........',
    '.#.......',
    '...#####.',
    '..######.',
    '..##.###.',
    '..######.',
    '...####..',
    '.........',
    '.........',
  ].map((r) => [...r].map((ch) => ch === '#'))
  const n = 9
  const op = (m, all) =>
    m.map((row, y) =>
      row.map((_, x) => {
        const vals = []
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) vals.push(m[y + dy]?.[x + dx] ?? false)
        return all ? vals.every(Boolean) : vals.some(Boolean)
      }),
    )
  const erode = (m) => op(m, true)
  const dilate = (m) => op(m, false)
  const panels = [
    ['Оригінал', 'шум + дірка', src],
    ['Erosion', 'з’їдає краї', erode(src)],
    ['Dilation', 'нарощує краї', dilate(src)],
    ['Opening', 'erosion → dilation\nприбирає шум', dilate(erode(src))],
    ['Closing', 'dilation → erosion\nзакриває дірки', erode(dilate(src))],
  ]
  const cs = 13, pw = n * cs, gap = (720 - 40 - 5 * pw) / 4
  let o = ''
  panels.forEach(([t, s, m], i) => {
    const x = 20 + i * (pw + gap)
    o += T(x + pw / 2, 18, t, 'b')
    o += grid(x, 36, n, n, cs, (r, c) => `class="sh ${m[r][c] ? 'c-a' : 'c-g'}" stroke-width="0.6" rx="1"`)
    o += T(x + pw / 2, 36 + pw + 26, s, 'sm')
  })
  return svg(215, o)
}

/* ---------------- 03 ---------------- */

function neuronFig() {
  const xs = [0.9, 0.4, 0.2], ws = [1.2, -0.7, 0.3], b = 0
  const z = xs.reduce((s, x, i) => s + x * ws[i], b)
  const y = 1 / (1 + Math.exp(-z))
  const names = ['яскравість', 'контраст', 'частка країв']
  let o = ''
  xs.forEach((x, i) => {
    const cy = 60 + i * 70
    o += A(192, cy, 368, 130 + (i - 1) * 16, ws[i] < 0 ? 'd' : 'a')
    o += T(280, (cy + 130 + (i - 1) * 16) / 2 - 12, `w${'₁₂₃'[i]} = ${String(ws[i]).replace('.', ',')}`, `sm c ${ws[i] < 0 ? 'c-d' : 'c-a'}`)
    o += `<circle cx="170" cy="${cy}" r="22" class="sh c-g"/>` + T(170, cy, String(x).replace('.', ','), 'mono')
    o += T(140, cy, names[i], 'sm', 'end')
  })
  o += `<circle cx="400" cy="130" r="32" class="sh c-k"/>` + T(400, 130, 'Σ', 'b')
  o += A(400, 40, 400, 96) + T(400, 30, 'b = 0 (зсув)', 'sm')
  o += T(400, 186, `z = Σ wᵢxᵢ + b = ${f2(z)}`, 'mono')
  o += A(433, 130, 478, 130) + B(480, 105, 100, 50, 'sigmoid', 'm')
  o += A(581, 130, 618, 130) + `<circle cx="650" cy="130" r="30" class="sh c-a"/>` + T(650, 130, f2(y), 'mono b')
  o += T(650, 186, 'ймовірність\n«вирва»', 'sm')
  return svg(240, o)
}

function gradientFig() {
  const panel = (x0, title, w0, factor, c) => {
    const X = (w) => x0 + 160 + w * 140
    const Y = (w) => 200 - w * w * 150
    let o = T(x0 + 160, 12, title, 'b')
    const curve = []
    for (let w = -1.02; w <= 1.02; w += 0.04) curve.push([X(w), Y(w)])
    o += P(curve, 'g', 'stroke-width="2.5"')
    o += `<line x1="${x0 + 10}" y1="212" x2="${x0 + 310}" y2="212" class="ln c-k" stroke-width="1"/>` + T(x0 + 310, 226, 'вага w', 'sm', 'end')
    const pts = [w0]
    for (let i = 0; i < 5; i++) pts.push(pts[i] * factor)
    pts.forEach((w, i) => {
      if (i) o += A(X(pts[i - 1]), Y(pts[i - 1]), X(w), Y(w), c)
    })
    pts.forEach((w, i) => (o += `<circle cx="${X(w)}" cy="${Y(w)}" r="${i ? 4.5 : 6}" class="sh c-${c}"/>`))
    o += `<circle cx="${X(0)}" cy="${Y(0)}" r="4" class="hd c-k"/>` + T(X(0), 226, 'мінімум', 'sm')
    return o
  }
  let o = panel(20, 'Вдалий learning rate', -0.95, 0.6, 'a')
  o += panel(380, 'Завеликий learning rate', 0.55, -1.12, 'd')
  o += T(180, 32, 'кроки зменшуються → збіжність', 'sm') + T(540, 32, 'перестрибує мінімум → розбіжність', 'sm')
  return svg(240, o)
}

function cnnFig() {
  const stack = (x, cy, size, n, c) => {
    let o = ''
    for (let i = n - 1; i >= 0; i--) o += R(x + i * 6, cy - size / 2 - i * 6, size, size, c, 3)
    return o
  }
  const cy = 120
  const items = [
    [20, 96, 1, 'g', 'плитка\n3×128×128'],
    [150, 96, 4, 'a', 'Conv+ReLU\n16×128×128'],
    [290, 54, 4, 'k', 'MaxPool\n16×64×64'],
    [400, 54, 6, 'a', 'Conv+ReLU\n32×64×64'],
    [520, 30, 6, 'k', 'MaxPool\n32×32×32'],
  ]
  let o = ''
  items.forEach(([x, s, n, c, l], i) => {
    o += stack(x, cy, s, n, c) + T(x + s / 2 + (n - 1) * 3, 210, l, 'sm')
    if (i) {
      const [px, ps, pn] = items[i - 1]
      o += A(px + ps + (pn - 1) * 6 + 6, cy, x - 6, cy)
    }
  })
  o += A(594, cy, 618, cy)
  o += R(622, 60, 14, 120, 'm', 3) + T(629, 210, 'Flatten\n32 768', 'sm')
  o += A(640, cy, 662, cy)
  o += `<circle cx="684" cy="${cy - 22}" r="15" class="sh c-a"/>` + T(684, cy - 22, 'В', 'sm b')
  o += `<circle cx="684" cy="${cy + 22}" r="15" class="sh c-g"/>` + T(684, cy + 22, 'Ф', 'sm b')
  o += T(684, 210, 'Linear\n2 класи', 'sm')
  o += T(360, 18, 'ознаки стають «глибшими» (більше карт), а карти — меншими', 'sm')
  return svg(240, o)
}

function loopFig() {
  let o = cycle(360, 158, 250, 108, [
    ['1. Forward\nmodel(x)', 'a'],
    ['2. Loss\ncriterion(ŷ, y)', 'a'],
    ['3. zero_grad()\nстерти старі', 'm'],
    ['4. backward()\nнові градієнти', 'm'],
    ['5. step()\nзсунути ваги', 'a'],
  ], 156, 54)
  o += T(360, 158, 'одна ітерація\n= один batch', 'sm')
  return svg(310, o)
}

/* ---------------- 04 ---------------- */

function transferFig() {
  const names = ['conv1', 'layer1', 'layer2', 'layer3', 'layer4']
  const row = (y, title, cols) => {
    let o = T(20, y - 18, title, 'b', 'start')
    names.forEach((n, i) => {
      const x = 20 + i * 108
      o += B(x, y, 92, 48, `${n}\n${cols[i] === 'g' ? 'заморожено' : 'вчиться'}`, cols[i])
      o += A(x + 94, y + 24, x + 106, y + 24)
    })
    o += B(560, y, 140, 48, 'нова fc\nвирва / фон', 'a')
    return o
  }
  let o = row(40, 'Фаза 1 · freeze: ваги ImageNet не чіпаємо, вчиться лише голова', ['g', 'g', 'g', 'g', 'g'])
  o += row(150, 'Фаза 2 · unfreeze: розморожуємо верхні блоки з меншим lr', ['g', 'g', 'g', 'm', 'm'])
  o += T(360, 228, 'стара fc на 1000 класів ImageNet викидається — замість неї Linear(512, 2)', 'sm')
  return svg(242, o)
}

function curvesFig() {
  const X = (e) => 60 + e * 20, Y = (l) => 200 - l * 170
  const train = (e) => 0.85 * Math.exp(-e / 7) + 0.06
  const val = (e) => 0.8 * Math.exp(-e / 6) + 0.2 + 0.0007 * Math.max(0, e - 8) ** 2
  let best = 0
  for (let e = 0; e <= 30; e += 0.5) if (val(e) < val(best)) best = e
  const pts = (f) => [...Array(61)].map((_, i) => [X(i / 2), Y(f(i / 2))])
  let o = ''
  o += `<rect x="${X(best)}" y="30" width="${X(30) - X(best)}" height="170" class="c-d" style="fill:var(--cs);opacity:.5"/>`
  o += `<line x1="60" y1="200" x2="${X(30) + 10}" y2="200" class="ln c-k" stroke-width="1"/><line x1="60" y1="24" x2="60" y2="200" class="ln c-k" stroke-width="1"/>`
  o += T(X(30), 216, 'епоха', 'sm', 'end') + T(52, 30, 'loss', 'sm', 'end')
  o += P(pts(train), 'a', 'stroke-width="2.5"') + P(pts(val), 'm', 'stroke-width="2.5"')
  o += `<line x1="${X(best)}" y1="30" x2="${X(best)}" y2="200" class="ln c-k" stroke-dasharray="5 4"/>`
  o += T(X(best), 226, `найкраща епоха ≈ ${Math.round(best)} (early stopping)`, 'sm')
  o += T(X(5), 180, 'обидві падають', 'sm') + T(X(25), 60, 'перенавчання:\nval росте, train падає', 'sm c c-d')
  o += T(X(30) + 14, Y(train(30)), 'train', 'sm c c-a', 'start') + T(X(30) + 14, Y(val(30)), 'val', 'sm c c-m', 'start')
  return svg(240, o)
}

function confusionFig() {
  const TP = 42, FN = 8, FP = 6, TN = 144
  const p = TP / (TP + FP), r = TP / (TP + FN), f1 = (2 * p * r) / (p + r)
  const x = 150, y = 50, s = 100
  let o = T(x + s, 18, 'передбачено', 'sm') + T(x + s / 2, 38, 'вирва', 'b') + T(x + s * 1.5, 38, 'фон', 'b')
  o += `<text x="40" y="${y + s}" text-anchor="middle" dominant-baseline="central" class="sm" transform="rotate(-90 40 ${y + s})">насправді</text>`
  o += T(x - 12, y + s / 2, 'вирва', 'b', 'end') + T(x - 12, y + s * 1.5, 'фон', 'b', 'end')
  const cell = (cx, cy, c, n, lbl) => R(cx, cy, s, s, c, 6) + T(cx + s / 2, cy + s / 2 - 10, String(n), 'b') + T(cx + s / 2, cy + s / 2 + 14, lbl, 'sm')
  o += cell(x, y, 'a', TP, 'TP') + cell(x + s, y, 'd', FN, 'FN · пропуск') + cell(x, y + s, 'm', FP, 'FP · хибна') + cell(x + s, y + s, 'g', TN, 'TN')
  const lines = [
    [`Precision = TP / (TP + FP) = ${TP}/${TP + FP} = ${f2(p)}`, 'скільки знайденого — правда'],
    [`Recall = TP / (TP + FN) = ${TP}/${TP + FN} = ${f2(r)}`, 'скільки вирв знайдено'],
    [`F1 = 2·P·R / (P + R) = ${f2(f1)}`, 'баланс P і R'],
  ]
  lines.forEach(([a, b], i) => (o += T(400, 70 + i * 52, a, 'mono', 'start') + T(400, 90 + i * 52, b, 'sm', 'start')))
  return svg(260, o)
}

/* ---------------- 05 ---------------- */

function iouFig() {
  const gt = [60, 50, 150, 120], pr = [120, 90, 150, 120]
  const v = iou(gt, pr)
  const ix = 120, iy = 90, iw = 90, ih = 80
  let o = `<defs><pattern id="fg-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#0e7c86" stroke-width="2"/></pattern></defs>`
  o += R(gt[0], gt[1], gt[2], gt[3], 'a', 2) + R(pr[0], pr[1], pr[2], pr[3], 'm', 2, 'style="fill-opacity:.55"')
  o += `<rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" fill="url(#fg-hatch)" opacity=".55"/>`
  o += T(gt[0] + 4, gt[1] - 12, 'істина (GT)', 'sm c c-a', 'start') + T(pr[0] + pr[2], pr[1] + pr[3] + 14, 'передбачення', 'sm c c-m', 'end')
  o += T(340, 90, 'IoU =', 'b', 'start')
  o += `<line x1="400" y1="90" x2="520" y2="90" class="ln c-k" stroke-width="1.5"/>`
  o += T(460, 70, 'перетин  ∩', 'sm') + T(460, 110, 'об’єднання  ∪', 'sm')
  o += T(540, 90, `= ${f2(v)}`, 'mono b', 'start')
  const ex = [
    [0.2, 'd', 'погано'],
    [0.5, 'm', 'поріг TP'],
    [0.85, 'a', 'добре'],
  ]
  ex.forEach(([target, c, lbl], i) => {
    // зсув другої рамки, щоб отримати потрібний IoU для квадратів 40×40: (40-d)/(40+d)
    const d = (40 * (1 - target)) / (1 + target)
    const x = 360 + i * 120, y = 160
    o += R(x, y, 40, 40, 'a', 1) + R(x + d, y, 40, 40, c, 1, 'style="fill-opacity:.5"')
    o += T(x + 40, y + 58, `IoU ${f2(iou([0, 0, 40, 40], [d, 0, 40, 40]))} · ${lbl}`, 'sm')
  })
  return svg(240, o)
}

function gridFig() {
  const x0 = 30, y0 = 30, cs = 40, cols = 8, rows = 5
  let o = grid(x0, y0, rows, cols, cs, () => 'class="sh c-g" stroke-width="0.8" rx="0"')
  const cx = x0 + 4.5 * cs + 6, cy = y0 + 2.5 * cs - 4
  o += `<rect x="${x0 + 4 * cs}" y="${y0 + 2 * cs}" width="${cs}" height="${cs}" class="sh c-m" style="fill-opacity:.6"/>`
  o += `<ellipse cx="${cx + 4}" cy="${cy + 2}" rx="34" ry="28" class="sh c-k" style="fill:#8a7a62;stroke:#5c4f3d"/>`
  const bx = [cx + 4 - 40, cy + 2 - 34, 80, 68]
  o += `<rect x="${bx[0]}" y="${bx[1]}" width="${bx[2]}" height="${bx[3]}" fill="none" class="ln c-a" stroke-width="2.5"/>`
  o += `<circle cx="${cx}" cy="${cy}" r="4" class="hd c-m"/>`
  o += A(cx, cy, bx[0], cy, 'm') + A(cx, cy, bx[0] + bx[2], cy, 'm') + A(cx, cy, cx, bx[1], 'm') + A(cx, cy, cx, bx[1] + bx[3], 'm')
  o += T(x0 + cols * cs / 2, y0 + rows * cs + 18, 'вирва потрапила в цю точку сітки', 'sm')
  const notes = [
    ['кожна точка сітки передбачає:', 'b'],
    ['• клас + confidence', ''],
    ['• 4 відстані до країв рамки', ''],
    ['  l, t, r, b  (anchor-free)', 'mono'],
    ['', ''],
    ['кілька точок «бачать» ту саму', 'sm'],
    ['вирву → дублі прибирає NMS', 'sm'],
    ['(YOLO26 — NMS-free за заявою)', 'sm'],
  ]
  notes.forEach(([t, c], i) => (o += T(375, 40 + i * 22, t, c, 'start')))
  return svg(260, o)
}

/* ---------------- 06 ---------------- */

function stagesFig() {
  let o = T(20, 18, 'Одностадійний (YOLO): один прохід', 'b', 'start')
  o += flow(32, 52, [['кадр', 'g'], ['backbone\nознаки', 'k'], ['neck\nFPN', 'k'], ['head\nрамки + класи', 'a'], ['NMS', 'm']])
  o += T(20, 118, 'Двостадійний (Faster R-CNN): спершу кандидати', 'b', 'start')
  o += flow(132, 52, [['кадр', 'g'], ['backbone\nознаки', 'k'], ['RPN\n~2000 регіонів', 'm'], ['RoI-класифікатор\nкожен регіон', 'k'], ['NMS', 'm']])
  o += T(360, 210, 'одна стадія — швидше; друга стадія дає точність ціною latency', 'sm')
  return svg(225, o)
}

function nmsFig() {
  const boxes = [
    [80, 60, 120, 100, 0.92],
    [94, 70, 120, 104, 0.81],
    [66, 48, 128, 110, 0.67],
    [100, 82, 108, 96, 0.4],
  ]
  const crater = (cx, cy) => `<ellipse cx="${cx}" cy="${cy}" rx="44" ry="38" style="fill:#8a7a62;stroke:#5c4f3d"/>`
  let o = T(150, 18, 'Сирий вихід: 4 рамки на одну вирву', 'b')
  o += crater(148, 118)
  boxes.forEach(([x, y, w, h, s], i) => {
    o += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" class="ln c-${i ? 'm' : 'a'}" stroke-width="2"/>`
    o += T(232, 60 + i * 20, f2(s), `sm b c c-${i ? 'm' : 'a'}`, 'start')
  })
  o += A(290, 118, 420, 118, 'k')
  o += T(355, 72, '1. взяти найвпевненішу\n2. видалити ті, де IoU > 0,5\n3. повторити', 'sm')
  o += T(570, 18, 'Після NMS', 'b')
  o += crater(568, 118)
  const [x, y, w, h, s] = boxes[0]
  o += `<rect x="${x + 420}" y="${y}" width="${w}" height="${h}" fill="none" class="ln c-a" stroke-width="2.5"/>` + T(x + 420 + w + 4, y + 8, f2(s), 'sm c c-a', 'start')
  const iou1 = boxes.slice(1).map((b) => f2(iou(boxes[0], b))).join(' · ')
  o += T(360, 214, `IoU слабших рамок із найкращою: ${iou1}`, 'sm')
  return svg(228, o)
}

function tilingFig() {
  let o = ''
  const big = (x, y, s) => {
    let r = R(x, y, s, s, 'g', 4)
    const pts = [[0.2, 0.3], [0.62, 0.18], [0.45, 0.6], [0.8, 0.72], [0.28, 0.82]]
    pts.forEach(([u, v]) => (r += `<circle cx="${x + u * s}" cy="${y + v * s}" r="${s / 60}" style="fill:#5c4f3d"/>`))
    return r
  }
  o += T(110, 18, 'Великий растр', 'b') + big(20, 34, 180) + T(110, 232, 'вирви — кілька пікселів', 'sm')
  // шлях 1: resize
  o += A(210, 80, 300, 70, 'd') + T(255, 56, 'resize', 'sm c c-d')
  o += R(310, 40, 56, 56, 'g', 3)
  ;[[0.2, 0.3], [0.62, 0.18], [0.45, 0.6], [0.8, 0.72]].forEach(([u, v]) => (o += `<circle cx="${310 + u * 56}" cy="${40 + v * 56}" r="0.7" style="fill:#5c4f3d"/>`))
  o += T(380, 50, 'до 1500 пкс → 2,8 м/пкс', 'sm', 'start') + T(380, 72, 'вирва 3,74 м ≈ 1,3 пкс → зникає', 'sm c c-d', 'start')
  // шлях 2: tiling
  o += A(210, 170, 300, 170, 'a') + T(255, 150, 'тайли', 'sm c c-a')
  const tx = 310, ty = 120, ts = 50, step = 40
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      o += `<rect x="${tx + c * step}" y="${ty + r * step}" width="${ts}" height="${ts}" class="sh c-a" style="fill-opacity:.18" stroke-dasharray="${(r + c) % 2 ? '4 3' : ''}"/>`
  o += `<rect x="${tx + step}" y="${ty}" width="${ts - step}" height="${3 * step + ts - step}" class="c-m" style="fill:var(--cs);opacity:.8"/>`
  o += T(450, 132, '640×640 у нативній роздільності', 'sm', 'start')
  o += T(450, 154, 'overlap 96 пкс (жовта смуга) ловить', 'sm', 'start') + T(450, 172, 'вирви на межі плиток', 'sm', 'start')
  o += T(450, 198, '→ детектор на кожній плитці', 'sm', 'start') + T(450, 216, '→ злиття + NMS по всьому растру', 'sm c c-a', 'start')
  return svg(245, o)
}

/* ---------------- 07 ---------------- */

function formatsFig() {
  const W = 640, H = 480, s = 0.36
  const box = { x: 288, y: 144, w: 96, h: 72 }
  const x0 = 20, y0 = 30
  let o = R(x0, y0, W * s, H * s, 'g', 2) + T(x0 + (W * s) / 2, 18, 'зображення 640 × 480', 'sm')
  o += `<rect x="${x0 + box.x * s}" y="${y0 + box.y * s}" width="${box.w * s}" height="${box.h * s}" class="sh c-a" style="fill-opacity:.4"/>`
  o += `<circle cx="${x0 + (box.x + box.w / 2) * s}" cy="${y0 + (box.y + box.h / 2) * s}" r="3" class="hd c-m"/>`
  o += `<circle cx="${x0 + box.x * s}" cy="${y0 + box.y * s}" r="3" class="hd c-d"/>`
  o += T(x0 + (W * s) / 2, y0 + H * s + 18, '● центр (YOLO)   ● кут (COCO / VOC)', 'sm')
  const cx = (box.x + box.w / 2) / W, cy = (box.y + box.h / 2) / H
  const n = (v) => v.toFixed(3)
  const rows = [
    ['YOLO .txt — частки 0…1, центр', `0 ${n(cx)} ${n(cy)} ${n(box.w / W)} ${n(box.h / H)}`, 'a'],
    ['COCO .json — пікселі, лівий-верхній кут', `"bbox": [${box.x}, ${box.y}, ${box.w}, ${box.h}]`, 'd'],
    ['Pascal VOC .xml — пікселі, два кути', `xmin ${box.x} ymin ${box.y} xmax ${box.x + box.w} ymax ${box.y + box.h}`, 'k'],
  ]
  rows.forEach(([t, code, c], i) => {
    const y = 40 + i * 66
    o += T(290, y, t, `b`, 'start') + R(290, y + 12, 410, 30, c, 6) + T(302, y + 27, code, 'mono', 'start')
  })
  return svg(240, o)
}

function leakageFig() {
  const groups = [
    ['#0e7c86', 'A'],
    ['#e39a26', 'B'],
    ['#b4472f', 'C'],
    ['#3463a8', 'D'],
  ]
  const tile = (x, y, g, warn) =>
    `<rect x="${x}" y="${y}" width="28" height="28" rx="4" style="fill:${groups[g][0]};opacity:.85"${warn ? ' stroke="#b4472f" stroke-width="3"' : ''}/>` +
    T(x + 14, y + 14, groups[g][1], 'sm b')
  const side = (x, y, w, label, tiles, warnSet = new Set()) => {
    let o = R(x, y, w, 52, 'g', 8) + T(x + 10, y - 10, label, 'sm', 'start')
    tiles.forEach((g, i) => (o += tile(x + 10 + i * 34, y + 12, g, warnSet.has(i))))
    return o
  }
  let o = T(20, 18, 'Випадковий split: «близнюки» з одного поля і в train, і в val', 'b', 'start')
  o += side(20, 48, 380, 'train', [0, 0, 1, 2, 2, 3, 1, 3, 0])
  o += side(440, 48, 160, 'val', [1, 2, 3], new Set([0, 1, 2]))
  o += T(620, 74, 'витік →\nmAP завищено', 'sm c c-d', 'start')
  o += T(20, 138, 'Grouped split: кожна група (поле / дата / блок) лише з одного боку', 'b', 'start')
  o += side(20, 168, 380, 'train', [0, 0, 0, 1, 1, 1, 2, 2, 2])
  o += side(440, 168, 160, 'val', [3, 3, 3])
  o += T(620, 194, 'чесна\nоцінка', 'sm c c-a', 'start')
  o += T(360, 244, 'однакова літера = плитки одного поля, що перекриваються (у вас — до 83 %)', 'sm')
  return svg(258, o)
}

/* ---------------- 08 ---------------- */

function prfFig() {
  const crater = (cx, cy, r) => `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 0.85}" style="fill:#8a7a62;stroke:#5c4f3d"/>`
  const gts = [[70, 70, 26], [190, 120, 20], [300, 60, 22], [110, 180, 18]]
  const preds = [[44, 48, 54, 46], [172, 102, 38, 36], [280, 42, 42, 40], [320, 160, 40, 36], [230, 172, 30, 28]]
  let o = R(10, 20, 370, 210, 'g', 6)
  gts.forEach(([x, y, r]) => (o += crater(x, y, r) + `<rect x="${x - r - 4}" y="${y - r - 2}" width="${2 * r + 8}" height="${2 * r * 0.85 + 4}" fill="none" class="ln c-a" stroke-dasharray="4 3"/>`))
  const gtBox = ([x, y, r]) => [x - r - 4, y - r - 2, 2 * r + 8, 2 * r * 0.85 + 4]
  let tp = 0
  const matched = new Set()
  preds.forEach((p) => {
    const j = gts.findIndex((g, k) => !matched.has(k) && iou(p, gtBox(g)) >= 0.5)
    const ok = j >= 0
    if (ok) (matched.add(j), tp++)
    o += `<rect x="${p[0]}" y="${p[1]}" width="${p[2]}" height="${p[3]}" fill="none" class="ln c-${ok ? 'm' : 'd'}" stroke-width="2.5"/>`
    if (!ok) o += T(p[0] + p[2] / 2, p[1] + p[3] + 12, 'FP', 'sm c c-d b')
  })
  gts.forEach((g, k) => {
    if (!matched.has(k)) o += T(g[0], g[1] + g[2] + 12, 'FN', 'sm c c-d b')
  })
  const fp = preds.length - tp, fn = gts.length - tp
  const p = tp / (tp + fp), r = tp / (tp + fn)
  o += T(410, 40, '┅ істина', 'sm c c-a', 'start') + T(482, 40, '□ збіг, IoU ≥ 0,5', 'sm c c-m', 'start') + T(612, 40, '□ хибна', 'sm c c-d', 'start')
  const rows = [
    [`TP = ${tp}   FP = ${fp}   FN = ${fn}`, 'mono b'],
    [`Precision = ${tp}/${tp + fp} = ${f2(p)}`, 'mono'],
    ['«чи можна вірити рамкам»', 'sm'],
    [`Recall = ${tp}/${tp + fn} = ${f2(r)}`, 'mono'],
    ['«скільки вирв знайдено»', 'sm'],
    [`F1 = ${f2((2 * p * r) / (p + r))}`, 'mono'],
  ]
  rows.forEach(([t, c], i) => (o += T(410, 82 + i * 26, t, c, 'start')))
  return svg(245, o)
}

function apFig() {
  const pr = [[0, 1], [0.1, 1], [0.2, 0.97], [0.3, 0.95], [0.4, 0.92], [0.5, 0.88], [0.6, 0.83], [0.7, 0.74], [0.8, 0.6], [0.85, 0.45]]
  let ap = 0
  for (let i = 1; i < pr.length; i++) ap += (pr[i][0] - pr[i - 1][0]) * pr[i][1]
  const X = (r) => 60 + r * 340, Y = (p) => 210 - p * 180
  const pts = pr.map(([r, p]) => [X(r), Y(p)])
  let o = `<path d="M${X(0)},${Y(0)} ${pr.map(([r, p], i) => (i ? `H${X(r)} V${Y(p)}` : `L${X(r)},${Y(p)}`)).join(' ')} V${Y(0)} Z" class="sh c-a" style="fill-opacity:.45" stroke="none"/>`
  o += P(pts, 'a', 'stroke-width="2.5"')
  o += `<line x1="60" y1="210" x2="410" y2="210" class="ln c-k" stroke-width="1"/><line x1="60" y1="24" x2="60" y2="210" class="ln c-k" stroke-width="1"/>`
  o += T(410, 226, 'recall', 'sm', 'end') + T(68, 12, 'precision', 'sm', 'start') +T(52, Y(1), '1', 'sm', 'end') + T(X(1), 226, '1', 'sm')
  o += T(X(0.35), Y(0.4), `AP ≈ ${f2(ap)}`, 'b') + T(X(0.35), Y(0.4) + 20, '= площа під кривою', 'sm')
  ;[[1, 'conf 0,9'], [5, 'conf 0,5'], [9, 'conf 0,1']].forEach(([i, l]) => {
    o += `<circle cx="${pts[i][0]}" cy="${pts[i][1]}" r="5" class="sh c-m"/>` + T(pts[i][0] + 8, pts[i][1] + (i === 1 ? 18 : -12), l, 'sm', 'start')
  })
  const notes = [
    ['поріг conf рухає точку вздовж кривої:', 'sm'],
    ['високий → P↑ R↓, низький → P↓ R↑', 'sm'],
    ['', ''],
    ['mAP@0,5', 'mono b'],
    ['AP при IoU ≥ 0,5, середнє по класах', 'sm'],
    ['', ''],
    ['mAP@[.5:.95]', 'mono b'],
    ['середнє AP для IoU 0,50 … 0,95', 'sm'],
    ['(крок 0,05) — карає неточні рамки', 'sm'],
  ]
  notes.forEach(([t, c], i) => (o += T(450, 40 + i * 21, t, c, 'start')))
  return svg(240, o)
}

/* ---------------- 09 ---------------- */

function maskFig() {
  // нерівна пляма в сітці 14×14; маска = клітинки всередині
  const n = 14, cs = 13
  const inside = (u, v) => {
    const dx = u - 7, dy = v - 7.2
    const ang = Math.atan2(dy, dx)
    const rad = 4.2 + 0.9 * Math.sin(3 * ang) + 0.5 * Math.cos(5 * ang)
    return Math.hypot(dx / 1.15, dy) < rad
  }
  const m = [...Array(n)].map((_, r) => [...Array(n)].map((_, c) => inside(c + 0.5, r + 0.5)))
  let minR = n, maxR = 0, minC = n, maxC = 0, area = 0
  m.forEach((row, r) => row.forEach((v, c) => v && ((area += 1), (minR = Math.min(minR, r)), (maxR = Math.max(maxR, r)), (minC = Math.min(minC, c)), (maxC = Math.max(maxC, c)))))
  const bboxArea = (maxR - minR + 1) * (maxC - minC + 1)
  const panel = (x0, title, useMask) => {
    let o = T(x0 + (n * cs) / 2, 18, title, 'b')
    o += grid(x0, 34, n, n, cs, (r, c) => {
      const inBox = r >= minR && r <= maxR && c >= minC && c <= maxC
      const on = useMask ? m[r][c] : inBox
      const cls = on ? (useMask ? 'c-a' : m[r][c] ? 'c-a' : 'c-m') : 'c-g'
      return `class="sh ${cls}" stroke-width="0.5" rx="1"`
    })
    return o
  }
  let o = panel(30, 'Рамка (bbox)', false)
  o += `<rect x="${30 + minC * cs}" y="${34 + minR * cs}" width="${(maxC - minC + 1) * cs}" height="${(maxR - minR + 1) * cs}" fill="none" class="ln c-m" stroke-width="2.5"/>`
  o += panel(270, 'Маска (mask)', true)
  o += T(30 + (n * cs) / 2, 34 + n * cs + 20, `${bboxArea} пкс, з них фон: ${bboxArea - area}`, 'sm')
  o += T(270 + (n * cs) / 2, 34 + n * cs + 20, `${area} пкс — лише пляма`, 'sm')
  const notes = [
    ['площа = mask.sum() × GSD²', 'mono'],
    ['', ''],
    [`рамка завищує площу на ${Math.round((bboxArea / area - 1) * 100)} %`, 'b'],
    ['(для цієї плями)', 'sm'],
    ['', ''],
    ['жовте — фон, що потрапив', 'sm'],
    ['у рамку; маска його не рахує', 'sm'],
  ]
  notes.forEach(([t, c], i) => (o += T(490, 60 + i * 22, t, c, 'start')))
  return svg(250, o)
}

function lineCrossingFig() {
  const lineY = 120
  let o = R(20, 20, 440, 200, 'g', 6)
  o += `<line x1="20" y1="${lineY}" x2="460" y2="${lineY}" class="ln c-d" stroke-width="2.5" stroke-dasharray="8 5"/>` + T(30, lineY - 12, 'лінія підрахунку', 'sm c c-d', 'start')
  const track = (pts, id, c) => {
    let s = P(pts, c, 'stroke-width="1.5" stroke-dasharray="3 3"')
    pts.forEach(([x, y], i) => {
      const last = i === pts.length - 1
      s += `<rect x="${x - 14}" y="${y - 12}" width="28" height="24" rx="3" fill="none" class="ln c-${c}" stroke-width="${last ? 2.5 : 1}" opacity="${0.35 + (0.65 * i) / (pts.length - 1)}"/>`
      s += `<circle cx="${x}" cy="${y}" r="2.5" class="hd c-${c}"/>`
    })
    const [lx, ly] = pts[pts.length - 1]
    return s + T(lx + 20, ly, `id ${id}`, `sm b c c-${c}`, 'start')
  }
  o += track([[100, 190], [120, 160], [145, 132], [170, 104], [195, 74]], 7, 'a')
  o += track([[300, 60], [325, 72], [352, 82], [380, 92]], 3, 'm')
  o += T(130, 205, 'кадр t … t+4', 'sm', 'start')
  const notes = [
    ['id 7: центр перейшов лінію', 'sm'],
    ['→ лічильник +1 (один раз на id)', 'sm c c-a'],
    ['', ''],
    ['id 3: рухається, але не перетнув', 'sm'],
    ['→ не рахуємо', 'sm'],
    ['', ''],
    ['перетинів: 1', 'mono b'],
  ]
  notes.forEach(([t, c], i) => (o += T(485, 50 + i * 24, t, c, 'start')))
  return svg(240, o)
}

/* ---------------- 10 ---------------- */

function driftFig() {
  const base = 170
  let o = T(360, 18, 'Розподіл яскравості плиток: train ≠ prod', 'b')
  o += hist(60, base, 600, 110, 11, 3.5, 'a', 48)
  o += `<g style="opacity:.75">${hist(60, base, 600, 95, 27, 4.5, 'm', 48)}</g>`
  o += `<line x1="60" y1="${base}" x2="660" y2="${base}" class="ln c-k" stroke-width="1"/>`
  o += T(60, base + 16, 'темніше', 'sm', 'start') + T(660, base + 16, 'світліше', 'sm', 'end')
  o += T(60 + (11 / 48) * 600, 40, 'train: мозаїка Esri', 'sm b c c-a') + T(60 + (27 / 48) * 600, 54, 'prod: ортофото, інший сезон', 'sm b c c-m')
  o += T(360, 210, 'модель бачила лише ліву «гору» — на правій confidence падає, recall просідає', 'sm')
  return svg(222, o)
}

function flywheelFig() {
  let o = cycle(360, 162, 250, 112, [
    ['Модель у проді\nversion N', 'a'],
    ['Моніторинг\nconfidence, розподіли', 'k'],
    ['Відбір складних\nlow-conf, нові домени', 'm'],
    ['Розмітка\n+ перевірка', 'k'],
    ['Дотренування\nversion N+1', 'a'],
  ], 168, 54)
  o += T(360, 162, 'кожен оберт —\nстійкіша модель', 'sm')
  return svg(318, o)
}

/* ---------------- 11 ---------------- */

function onnxFig() {
  let o = B(20, 95, 110, 54, 'best.pt\nPyTorch', 'g')
  o += A(132, 122, 178, 122) + T(155, 106, 'export', 'sm')
  o += B(180, 95, 120, 54, 'model.onnx\nграф + ваги', 'a')
  const rts = [
    ['ONNX Runtime · CPU', 'ноутбук, сервер'],
    ['ORT · CUDA', 'GPU'],
    ['TensorRT · FP16/INT8', 'Jetson'],
    ['OpenVINO / RKNN', 'Intel, NPU-плати'],
  ]
  rts.forEach(([a, b], i) => {
    const y = 20 + i * 54
    o += A(302, 122, 398, y + 22, 'a') + B(400, y, 180, 44, a, 'k') + T(592, y + 22, b, 'sm', 'start')
  })
  o += T(160, 196, 'PyTorch потрібен лише для навчання;\nу проді — тільки runtime', 'sm')
  return svg(240, o)
}

function quantFig() {
  const vals = [-2.1, -1.3, -0.4, 0.15, 0.9, 1.7, 2.4]
  const lo = -2.5, hi = 2.5
  const scale = (hi - lo) / 255
  const zp = Math.round(-128 - lo / scale)
  const q = (x) => Math.max(-128, Math.min(127, Math.round(x / scale) + zp))
  const X = (x) => 80 + ((x - lo) / (hi - lo)) * 560
  const Xq = (v) => 80 + ((v + 128) / 255) * 560
  let o = T(20, 40, 'FP32', 'b', 'start') + T(20, 58, '4 байти', 'sm', 'start')
  o += `<line x1="80" y1="48" x2="640" y2="48" class="ln c-a" stroke-width="3"/>`
  o += T(20, 160, 'INT8', 'b', 'start') + T(20, 178, '1 байт', 'sm', 'start')
  for (let v = -128; v <= 127; v += 8) o += `<line x1="${Xq(v)}" y1="162" x2="${Xq(v)}" y2="174" class="ln c-m" stroke-width="1"/>`
  o += `<line x1="80" y1="168" x2="640" y2="168" class="ln c-m" stroke-width="1.5"/>`
  o += T(80, 192, '−128', 'sm') + T(640, 192, '127', 'sm')
  vals.forEach((x) => {
    o += A(X(x), 52, Xq(q(x)), 160, 'k')
    o += `<circle cx="${X(x)}" cy="48" r="5" class="sh c-a"/>` + T(X(x), 28, String(x).replace('.', ','), 'sm')
    o += T(Xq(q(x)), 140, String(q(x)), 'mono halo')
  })
  o += T(360, 222, `q = round(x / scale) + zero_point · scale ≈ ${scale.toFixed(4).replace('.', ',')} · zero_point = ${zp} · модель у 4× менша`, 'sm')
  o += T(360, 242, 'діапазон (−2,5…2,5) підбирає calibration на ~100–500 реальних плитках', 'sm')
  return svg(256, o)
}

// один scale на тензор, де поруч координати й confidence (числа з work/11-edge/models/int8_full.onnx)
function sharedScaleFig() {
  const scale = 4.94
  const fmt = (v) => String(v).replace('.', ',')
  const row = (y, name, v, unit, c) => {
    const q = Math.round(v / scale)
    return (
      B(20, y, 150, 50, `${name}\n${fmt(v)}${unit}`, 'k') +
      A(172, y + 25, 238, y + 25) +
      A(412, y + 25, 468, y + 25, c) +
      B(470, y, 230, 50, `round = ${q}\nназад: ${fmt(+(q * scale).toFixed(1))}${unit}`, c)
    )
  }
  let o = T(325, 20, 'Concat → один тензор', 'b') + T(585, 20, 'після INT8', 'b') + T(95, 20, 'FP32', 'b')
  o += R(240, 40, 170, 130, 'a') + T(325, 105, `÷ scale = ${fmt(scale)}\nспільний для\nвсіх чисел`)
  o += row(40, 'координата x', 312, ' px', 'a') + row(120, 'confidence', 0.53, '', 'd')
  o += T(360, 196, 'координата втратила 1 px, а confidence зникла: усі рамки «невпевнені» → mAP = 0', 'sm')
  return svg(212, o)
}

/* ---------------- 12 ---------------- */

// test F1 з work/12-capstone/out/methods.csv
function methodsFig() {
  const rows = [
    ['FP32, повний кадр', 0.481, 0.747],
    ['INT8, повний кадр', 0.374, 0.747],
    ['FP32, плитка 2500', 0.556, 0.771],
    ['INT8, плитка 2500', 0.57, 0.779],
  ]
  const X = (v) => 190 + v * 480
  let o = T(190, 16, 'серія location', 'sm b c c-m', 'start') + T(310, 16, 'решта test', 'sm b c c-a', 'start')
  rows.forEach(([name, loc, rest], i) => {
    const y = 34 + i * 50
    o += T(180, y + 17, name, i === 3 ? 'b' : '', 'end')
    o += R(X(0), y, X(loc) - X(0), 15, 'm', 2) + T(X(loc) + 8, y + 8, f2(loc), 'sm', 'start')
    o += R(X(0), y + 18, X(rest) - X(0), 15, 'a', 2) + T(X(rest) + 8, y + 26, f2(rest), 'sm', 'start')
  })
  o += `<line x1="${X(0)}" y1="28" x2="${X(0)}" y2="224" class="ln c-k" stroke-width="1"/>`
  o += T(X(0), 238, 'F1: 0', 'sm', 'start') + T(X(1), 238, '1', 'sm')
  return svg(250, o)
}

function pipelineFig() {
  let o = flow(40, 62, [
    ['Дані\nзаняття 01, 07', 'g'],
    ['Розмітка\n07', 'k'],
    ['Тренування\n03, 04, 08', 'a'],
    ['Валідація\n08', 'a'],
    ['Деплой\n11', 'm'],
    ['Моніторинг\n10', 'm'],
  ], { gap: 16 })
  const bw = (680 - 16 * 5) / 6
  const xEnd = 20 + 5 * (bw + 16) + bw / 2, xStart = 20 + bw / 2
  o += `<path d="M${xEnd},104 V140 H${xStart} V112" class="ln c-a" stroke-dasharray="6 4"/>`
  o += A(xStart, 120, xStart, 104, 'a')
  o += T(360, 156, 'data flywheel: складні кадри з моніторингу повертаються в дані', 'sm c c-a')
  o += T(360, 20, 'кожен етап має свій артефакт і версію → відтворюваність', 'sm')
  return svg(172, o)
}

export const figures = [
  { lesson: 'images-filtering', after: 'array', svg: arrayFig(), caption: 'Кольорове зображення — це три матриці (R, G, B) розміром H×W. Кожна клітинка — число 0…255.' },
  { lesson: 'images-filtering', after: 'histogram', svg: histogramFig(), caption: 'Розтяг контрасту p2–p98: вузький темний «горб» гістограми розтягується на весь діапазон 0–255.' },
  { lesson: 'images-filtering', after: 'convolution', svg: convolutionFig(), caption: 'Згортка: ядро 3×3 ковзає по входу; у кожній позиції — поелементний добуток і сума. Числа пораховано для ядра «країв» із коду вище.' },
  { lesson: 'edges-contours', after: 'canny', svg: cannyFig(), caption: 'Canny — це не один фільтр, а конвеєр із чотирьох кроків.' },
  { lesson: 'edges-contours', after: 'canny', svg: sobelVsCannyFig(), caption: 'Sobel + поріг дає товстий край у кілька пікселів, а Canny після придушення не-максимумів (NMS) лишає лінію в 1 піксель. Профіль — розмита сходинка яскравості, значення пораховано в коді схеми.' },
  { lesson: 'edges-contours', after: 'morphology', svg: morphologyFig(), caption: 'Морфологія з ядром 3×3 на одній масці. Результати пораховано тими самими операціями, що й cv2.erode / cv2.dilate.' },
  { lesson: 'neural-nets-from-zero', after: 'neuron', svg: neuronFig(), caption: 'Нейрон із коду вище: зважена сума ознак плитки + зсув, потім sigmoid дає ймовірність.' },
  { lesson: 'neural-nets-from-zero', after: 'gradient-descent', svg: gradientFig(), caption: 'Градієнтний спуск: кожен крок рухає вагу проти градієнта. Learning rate задає довжину кроку.' },
  { lesson: 'neural-nets-from-zero', after: 'cnn', svg: cnnFig(), caption: 'Форми тензорів у CNN із практики: дві пари Conv+ReLU+MaxPool, потім Flatten і Linear на 2 класи.' },
  { lesson: 'neural-nets-from-zero', after: 'loop', svg: loopFig(), caption: 'П’ять кроків тренувального циклу повторюються для кожного batch.' },
  { lesson: 'resnet18-transfer-learning', after: 'strategies', svg: transferFig(), caption: 'Transfer learning на ResNet18: спершу вчимо лише нову голову, потім обережно розморожуємо верхні блоки.' },
  { lesson: 'resnet18-transfer-learning', after: 'curves', svg: curvesFig(), caption: 'Типові криві: коли val loss починає рости, а train loss падає далі, модель запам’ятовує train.' },
  { lesson: 'resnet18-transfer-learning', after: 'confusion', svg: confusionFig(), caption: 'Confusion matrix для «вирва / фон» і метрики, які з неї рахуються (приклад чисел).' },
  { lesson: 'yolo-detection', after: 'grid', svg: gridFig(), caption: 'Anchor-free: точка сітки, у яку потрапив центр об’єкта, передбачає відстані до чотирьох країв рамки.' },
  { lesson: 'yolo-detection', after: 'confidence', svg: iouFig(), caption: 'IoU — площа перетину, поділена на площу об’єднання. Внизу — як виглядають IoU 0,2 / 0,5 / 0,85.' },
  { lesson: 'detector-architectures-sahi', after: 'stages', svg: stagesFig(), caption: 'Одностадійний детектор робить усе за один прохід; двостадійний спершу шукає регіони-кандидати.' },
  { lesson: 'detector-architectures-sahi', after: 'nms', svg: nmsFig(), caption: 'NMS залишає найвпевненішу рамку й прибирає її дублі за IoU.' },
  { lesson: 'detector-architectures-sahi', after: 'tiling', svg: tilingFig(), caption: 'Зменшення растра стирає дрібні вирви; тайлінг із перекриттям зберігає нативну роздільність.' },
  { lesson: 'data-labeling', after: 'formats', svg: formatsFig(), caption: 'Одна й та сама рамка в трьох форматах. Найчастіша помилка — сплутати центр і кут або частки й пікселі.' },
  { lesson: 'data-labeling', after: 'leakage', svg: leakageFig(), caption: 'Grouped split тримає всі плитки однієї групи по один бік — інакше модель «впізнає» val, а не узагальнює.' },
  { lesson: 'yolo-finetune-validation', after: 'prf', svg: prfFig(), caption: 'TP/FP/FN на одному кадрі: передбачення — TP, якщо IoU з істиною ≥ 0,5.' },
  { lesson: 'yolo-finetune-validation', after: 'ap', svg: apFig(), caption: 'Крива precision–recall при зміні порогу confidence. AP — площа під нею.' },
  { lesson: 'segmentation-tracking', after: 'mask', svg: maskFig(), caption: 'Рамка vs маска для тієї самої плями: маска рахує лише пікселі об’єкта.' },
  { lesson: 'segmentation-tracking', after: 'line-crossing', svg: lineCrossingFig(), caption: 'Трекер тримає id між кадрами; лічильник спрацьовує, коли центр рамки перетинає лінію.' },
  { lesson: 'drift-active-learning', after: 'drifts', svg: driftFig(), caption: 'Domain shift: розподіл вхідних даних у продакшені зсунутий відносно train.' },
  { lesson: 'drift-active-learning', after: 'flywheel', svg: flywheelFig(), caption: 'Data flywheel: модель сама підказує, які кадри розмітити наступними.' },
  { lesson: 'edge-onnx-quantization', after: 'onnx', svg: onnxFig(), caption: 'Один ONNX-файл запускається на різному залізі через різні runtime.' },
  { lesson: 'edge-onnx-quantization', after: 'quantization', svg: quantFig(), caption: 'INT8-квантизація: діапазон float відображається на 256 цілих рівнів через scale і zero_point.' },
  { lesson: 'edge-onnx-quantization', after: 'head', svg: sharedScaleFig(), caption: 'Чому INT8 на весь граф дає mAP = 0: координати й confidence в одному тензорі ділять спільний scale.' },
  { lesson: 'pipeline-capstone', after: 'methods', svg: methodsFig(), caption: 'Тайлінг піднімає F1 на великих кадрах і прибирає втрату від INT8; решта test не страждає.' },
  { lesson: 'pipeline-capstone', after: 'stages', svg: pipelineFig(), caption: 'Наскрізний пайплайн курсу й заняття, де кожен етап розбирали.' },
]
