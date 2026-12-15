<script setup>
import { computed, ref } from 'vue'

// Розмір train-набору умовний, його можна змінити повзунком.
const n = ref(1000)
const epochs = ref(50)
const imgsz = ref(640)
const batch = ref(16)
const lrExp = ref(-3) // lr0 = 10^lrExp
const wdExp = ref(-3.3) // weight_decay = 10^wdExp
const LRF = 0.01 // Ultralytics за замовчуванням

const lr0 = computed(() => 10 ** lrExp.value)
const wd = computed(() => 10 ** wdExp.value)

const stepsEpoch = computed(() => Math.ceil(n.value / batch.value))
const totalSteps = computed(() => stepsEpoch.value * epochs.value)
// вартість кроку ~ batch × imgsz²; відносно базового запуску 16 × 640²
const vramRel = computed(() => (batch.value * imgsz.value ** 2) / (16 * 640 ** 2))
const timeRel = computed(() => (n.value * epochs.value * imgsz.value ** 2) / (1000 * 50 * 640 ** 2))
// вирва 20 px на 640 → скільки px на вході мережі
const craterPx = computed(() => (20 * imgsz.value) / 640)

// lr лінійно від lr0 до lr0*LRF
const lrAt = (t) => lr0.value * (1 - t * (1 - LRF))
// AdamW: ваги щокроку множаться на (1 - lr*wd) → сумарно exp(-Σ lr*wd)
const shrink = computed(() => {
  const steps = Math.min(totalSteps.value, 5000)
  const k = totalSteps.value / steps
  let s = 0
  for (let i = 0; i < steps; i++) s += lrAt(i / steps) * wd.value * k
  return Math.exp(-s)
})

// графік lr в абсолютній шкалі 0…0.1, щоб було видно різницю між lr0
const W = 260
const H = 80
const LR_MAX = 0.1
const y = (v) => (H - 6 - (v / LR_MAX) * (H - 14)).toFixed(1)
const path = computed(() => `M0,${y(lrAt(0))} L${W},${y(lrAt(1))}`)

const fmt = (v, d = 2) => v.toLocaleString('uk-UA', { maximumFractionDigits: d })
const pct = (v) => `${fmt(v * 100, v < 0.1 ? 1 : 0)} %`
const reset = () => {
  n.value = 1000
  epochs.value = 50
  imgsz.value = 640
  batch.value = 16
  lrExp.value = -3
  wdExp.value = -3.3
}
</script>

<template>
  <div class="hyperlab">
    <div class="hyperlab__head">
      <span class="hyperlab__title">Пограйтесь із параметрами</span>
      <button type="button" class="hyperlab__reset" @click="reset">Скинути до 50 / 640 / 16</button>
    </div>

    <div class="hyperlab__grid">
      <div class="hyperlab__controls">
        <label class="hl-row">
          <span>зображень у train <small>(умовно)</small></span>
          <output>{{ n }}</output>
          <input v-model.number="n" type="range" min="200" max="5000" step="100" />
        </label>
        <label class="hl-row">
          <code>epochs</code>
          <output>{{ epochs }}</output>
          <input v-model.number="epochs" type="range" min="5" max="200" step="5" />
        </label>
        <label class="hl-row">
          <code>imgsz</code>
          <output>{{ imgsz }}</output>
          <input v-model.number="imgsz" type="range" min="320" max="1280" step="32" />
        </label>
        <label class="hl-row">
          <code>batch</code>
          <output>{{ batch }}</output>
          <input v-model.number="batch" type="range" min="2" max="64" step="2" />
        </label>
        <label class="hl-row">
          <code>lr0</code>
          <output>{{ fmt(lr0, 4) }}</output>
          <input v-model.number="lrExp" type="range" min="-4" max="-1" step="0.1" />
        </label>
        <label class="hl-row">
          <code>weight_decay</code>
          <output>{{ fmt(wd, 5) }}</output>
          <input v-model.number="wdExp" type="range" min="-5" max="-2" step="0.1" />
        </label>
      </div>

      <div class="hyperlab__out">
        <div class="hl-stat">
          <b>{{ fmt(stepsEpoch, 0) }}</b>
          <span>кроків за епоху <small>= {{ n }} / {{ batch }}</small></span>
        </div>
        <div class="hl-stat">
          <b>{{ fmt(totalSteps, 0) }}</b>
          <span>кроків за все навчання <small>= epochs × кроки за епоху</small></span>
        </div>
        <div class="hl-stat">
          <b>×{{ fmt(vramRel) }}</b>
          <span>VRAM на крок <small>∝ batch × imgsz²</small></span>
        </div>
        <div class="hl-stat">
          <b>×{{ fmt(timeRel) }}</b>
          <span>час навчання <small>∝ зображення × epochs × imgsz²</small></span>
        </div>
        <div class="hl-stat" :class="{ 'hl-stat--bad': craterPx < 16 }">
          <b>{{ fmt(craterPx, 1) }} px</b>
          <span>
            вирва 20 px (на 640) на вході мережі
            <small v-if="craterPx < 16">менше 16 px — легко пропустити</small>
            <small v-else>достатньо для детекції</small>
          </span>
        </div>
        <div class="hl-stat">
          <b>{{ pct(shrink) }}</b>
          <span>
            початкової норми ваг лишає weight decay
            <small>exp(−Σ lr·wd), без урахування градієнта</small>
          </span>
        </div>
      </div>
    </div>

    <div class="hyperlab__lr">
      <svg :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="none" role="img" aria-label="Графік learning rate за навчання">
        <path :d="path" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke" />
      </svg>
      <div class="hyperlab__lrcap">
        <span>lr на старті: <b>{{ fmt(lr0, 4) }}</b></span>
        <span>в кінці: <b>{{ fmt(lrAt(1), 6) }}</b> <small>(lr0 × lrf, lrf = 0.01)</small></span>
      </div>
    </div>
    <p class="hyperlab__note">
      Спрощена модель: оцінки VRAM і часу — за порядком величини, реальні цифри залежать від GPU, кешу й аугментацій. Шкала графіка lr: 0…0.1.
    </p>
  </div>
</template>

<style scoped>
.hyperlab {
  margin: 1.4rem 0;
  padding: 1.2rem 1.3rem;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
}
.hyperlab__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;
}
.hyperlab__title {
  font-family: var(--font-display);
  font-size: 0.95rem;
}
.hyperlab__reset {
  font: inherit;
  font-size: 0.8rem;
  padding: 0.3rem 0.7rem;
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-sm);
  background: var(--surface-soft);
  color: var(--ink-soft);
  cursor: pointer;
}
.hyperlab__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 1.4rem;
}
@media (max-width: 760px) {
  .hyperlab__grid {
    grid-template-columns: 1fr;
  }
}
.hl-row {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 0.15rem 0.6rem;
  margin-bottom: 0.8rem;
  font-size: 0.85rem;
  color: var(--ink-soft);
}
.hl-row output {
  font-family: var(--font-mono);
  font-weight: 600;
  color: var(--teal-deep);
}
.hl-row input {
  grid-column: 1 / -1;
  width: 100%;
  accent-color: var(--teal);
}
.hyperlab small {
  color: var(--ink-mute);
}
.hyperlab__out {
  display: grid;
  gap: 0.5rem;
  align-content: start;
}
.hl-stat {
  display: grid;
  grid-template-columns: 6.5rem 1fr;
  align-items: center;
  gap: 0.7rem;
  padding: 0.5rem 0.7rem;
  background: var(--teal-soft);
  border-radius: var(--radius-sm);
  font-size: 0.82rem;
  color: var(--ink-soft);
}
.hl-stat b {
  font-family: var(--font-mono);
  font-size: 1.05rem;
  color: var(--teal-deep);
}
.hl-stat small {
  display: block;
}
.hl-stat--bad {
  background: var(--amber-soft);
}
.hl-stat--bad b {
  color: var(--danger);
}
.hyperlab__lr {
  margin-top: 1rem;
  color: var(--teal);
}
.hyperlab__lr svg {
  display: block;
  width: 100%;
  height: 80px;
  background: var(--surface-soft);
  border-radius: var(--radius-sm);
}
.hyperlab__lrcap {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  margin-top: 0.3rem;
  font-size: 0.8rem;
  color: var(--ink-soft);
}
.hyperlab__note {
  margin: 0.8rem 0 0;
  font-size: 0.78rem;
  color: var(--ink-mute);
}
</style>
