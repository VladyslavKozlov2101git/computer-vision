<script setup>
import RichText from '../components/RichText.vue'
import { lessons, roadmap } from '../data/lessons'
import { glossary } from '../data/glossary'
import { useProgress } from '../composables/useProgress'

const { completedCount, isDone } = useProgress()

function lessonTime(number) {
  return lessons.find((lesson) => lesson.number === number)?.time
}
</script>

<template>
  <div class="home">
    <section class="home-hero">
      <div class="home-hero__copy">
        <span class="eyebrow">Персональний курс · kupiansk_craters</span>
        <h1 class="home-hero__title">Атлас комп’ютерного зору</h1>
        <p class="home-hero__lead">
          Дванадцять занять від пікселя до детектора: фільтри, краї, CNN, YOLO, дані,
          сегментація й edge. Усе — на ваших плитках вирв. Кожне поняття підкреслене:
          наведіть або клікніть, щоб відкрити визначення.
        </p>
        <p class="home-hero__demo">
          <RichText
            text="Спробуйте: наведіть на {{loss}} або {{map|mAP}} — це і є словничок у дії."
          />
        </p>
        <div class="home-hero__actions">
          <RouterLink to="/lesson/images-filtering" class="button button--primary">
            Почати заняття 01
          </RouterLink>
          <RouterLink to="/glossary" class="button button--ghost">Відкрити словничок</RouterLink>
        </div>
        <dl class="home-stats">
          <div class="home-stats__item">
            <dt>Занять</dt>
            <dd>{{ roadmap.length }}</dd>
          </div>
          <div class="home-stats__item">
            <dt>Пройдено</dt>
            <dd>{{ completedCount }}</dd>
          </div>
          <div class="home-stats__item">
            <dt>Термінів</dt>
            <dd>{{ glossary.length }}</dd>
          </div>
        </dl>
      </div>

      <div class="hero-chart" role="img" aria-label="Крива loss, що спадає від першої до десятої епохи">
        <div class="hero-chart__head">
          <span class="hero-chart__label">TRAIN LOSS</span>
          <span class="hero-chart__delta">↓ 0.041</span>
        </div>
        <svg viewBox="0 0 440 280" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="lossFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#0e7c86" stop-opacity=".22" />
              <stop offset="100%" stop-color="#0e7c86" stop-opacity="0" />
            </linearGradient>
          </defs>
          <g stroke="#134e4a" stroke-opacity=".12">
            <path d="M20 40h400M20 100h400M20 160h400M20 220h400" />
            <path d="M20 40v180M100 40v180M180 40v180M260 40v180M340 40v180M420 40v180" />
          </g>
          <path
            class="hero-chart__area"
            d="M20 58 C 60 62, 80 82, 110 74 S 160 100, 190 94 S 240 122, 275 118 S 330 166, 365 168 S 405 196, 420 198 L420 220 L20 220 Z"
            fill="url(#lossFill)"
          />
          <path
            class="hero-chart__line"
            pathLength="1"
            d="M20 58 C 60 62, 80 82, 110 74 S 160 100, 190 94 S 240 122, 275 118 S 330 166, 365 168 S 405 196, 420 198"
            stroke="#0e7c86"
            stroke-width="2.4"
            stroke-linecap="round"
          />
          <circle cx="20" cy="58" r="4" fill="#f5a524" />
          <circle cx="420" cy="198" r="4" fill="#0e7c86" />
          <text x="20" y="38" fill="#4b5563" font-family="JetBrains Mono, monospace" font-size="10">high</text>
          <text x="396" y="216" fill="#4b5563" font-family="JetBrains Mono, monospace" font-size="10">low</text>
        </svg>
        <div class="hero-chart__foot">
          <span>epoch 0</span>
          <span class="hero-chart__note">forward → loss → backward → step</span>
          <span>epoch 10</span>
        </div>
      </div>
    </section>

    <section class="home-section">
      <div class="section-head">
        <span class="eyebrow">Маршрут</span>
        <h2 class="section-head__title">Дванадцять кроків: від пікселя до детектора</h2>
        <p class="section-head__note">
          Як у курсі Beetroot, але з прикладами ваших вирв: кожне заняття спирається на попереднє.
        </p>

      </div>

      <div class="lesson-grid">
        <template v-for="item in roadmap" :key="item.number">
          <RouterLink
            v-if="item.available"
            :to="`/lesson/${item.slug}`"
            class="lesson-card"
          >
            <div class="lesson-card__top">
              <span class="lesson-card__num">{{ item.number }}</span>
              <span
                class="lesson-card__badge"
                :class="{ 'lesson-card__badge--done': isDone(item.slug) }"
              >
                {{ isDone(item.slug) ? 'пройдено' : 'доступно' }}
              </span>
            </div>
            <h3 class="lesson-card__title">{{ item.title }}</h3>
            <p class="lesson-card__note">{{ item.note }}</p>
            <div class="lesson-card__foot">
              <span>{{ lessonTime(item.number) }}</span>
              <span class="lesson-card__arrow" aria-hidden="true">→</span>
            </div>
          </RouterLink>

          <div v-else class="lesson-card lesson-card--soon">
            <div class="lesson-card__top">
              <span class="lesson-card__num">{{ item.number }}</span>
              <span class="lesson-card__lock">скоро</span>
            </div>
            <h3 class="lesson-card__title">{{ item.title }}</h3>
            <p class="lesson-card__note">{{ item.note }}</p>
            <div class="lesson-card__foot">
              <span class="lesson-card__hint">у черзі</span>
            </div>
          </div>
        </template>
      </div>
    </section>

    <section class="home-section">
      <div class="how-strip">
        <div class="how-strip__item">
          <span class="how-strip__num">01</span>
          <h3>Прочитайте теорію</h3>
          <p>Концепції, зв’язок із дисертацією і просте пояснення «на пальцях».</p>
        </div>
        <div class="how-strip__item">
          <span class="how-strip__num">02</span>
          <h3>Пройдіть квіз</h3>
          <p>Спершу своя відповідь — потім розгорніть правильну.</p>
        </div>
        <div class="how-strip__item">
          <span class="how-strip__num">03</span>
          <h3>Виконайте практику</h3>
          <p>Код, чекліст і артефакт, який складеться в capstone.</p>
        </div>
      </div>
      <p class="home-rule">
        Правило курсу: <strong>кожне число — з джерела або з власного прогону.</strong>
      </p>
    </section>
  </div>
</template>
