<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { roadmap } from '../data/lessons'
import { glossary } from '../data/glossary'
import { useUi } from '../composables/useUi'

const route = useRoute()
const { state, closeNav } = useUi()

const readyCount = computed(() => roadmap.filter((item) => item.available).length)
const progressPercent = computed(() => (readyCount.value / roadmap.length) * 100)

function isLessonActive(slug) {
  return route.name === 'lesson' && route.params.slug === slug
}
</script>

<template>
  <div v-if="state.navOpen" class="rail-overlay" @click="closeNav" />

  <aside class="rail" :class="{ 'rail--open': state.navOpen }">
    <RouterLink to="/" class="brand" @click="closeNav">
      <span class="brand__mark" aria-hidden="true">
        <svg viewBox="0 0 48 48" fill="none">
          <circle cx="24" cy="24" r="19" stroke="currentColor" stroke-opacity=".28" />
          <circle cx="24" cy="24" r="12.5" stroke="currentColor" stroke-opacity=".5" />
          <circle cx="24.5" cy="25" r="5.2" fill="currentColor" />
          <circle cx="32" cy="16.5" r="2.1" fill="currentColor" fill-opacity=".55" />
          <circle cx="15" cy="33" r="1.4" fill="currentColor" fill-opacity=".4" />
        </svg>
      </span>
      <span class="brand__text">
        <span class="brand__title">CV ATLAS</span>
        <span class="brand__sub">Детекція вирв · дисертація</span>
      </span>
    </RouterLink>

    <nav class="rail__nav" aria-label="Навчальний план">
      <span class="rail__label">Навчальний план</span>

      <RouterLink
        to="/"
        class="rail__home"
        :class="{ 'is-active': route.name === 'home' }"
        @click="closeNav"
      >
        <span class="rail__num">00</span>
        <span class="rail__name">Огляд курсу</span>
      </RouterLink>

      <template v-for="item in roadmap" :key="item.number">
        <RouterLink
          v-if="item.available"
          :to="`/lesson/${item.slug}`"
          class="rail__item"
          :class="{ 'is-active': isLessonActive(item.slug) }"
          @click="closeNav"
        >
          <span class="rail__num">{{ item.number }}</span>
          <span class="rail__name">{{ item.short }}</span>
          <span class="rail__dot" aria-hidden="true" />
        </RouterLink>
        <span v-else class="rail__item rail__item--soon">
          <span class="rail__num">{{ item.number }}</span>
          <span class="rail__name">{{ item.short }}</span>
          <span class="rail__soon">скоро</span>
        </span>
      </template>
    </nav>

    <div class="rail__foot">
      <RouterLink
        to="/glossary"
        class="rail__gloss"
        :class="{ 'is-active': route.name === 'glossary' }"
        @click="closeNav"
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4.5 5.5A2.5 2.5 0 0 1 7 3h4v18H7a2.5 2.5 0 0 1-2.5-2.5v-13Z"
            stroke="currentColor"
          />
          <path d="M19.5 5.5A2.5 2.5 0 0 0 17 3h-4v18h4a2.5 2.5 0 0 0 2.5-2.5v-13Z" stroke="currentColor" />
        </svg>
        <span class="rail__gloss-name">Словничок</span>
        <span class="rail__count">{{ glossary.length }}</span>
      </RouterLink>

      <p class="rail__meta">kupiansk_craters · YOLO26-n</p>

      <div class="rail__progress">
        <div class="rail__progress-head">
          <span>Готово занять</span>
          <span>{{ readyCount }} / {{ roadmap.length }}</span>
        </div>
        <div class="rail__progress-track">
          <span class="rail__progress-fill" :style="{ width: `${progressPercent}%` }" />
        </div>
      </div>
    </div>
  </aside>
</template>
