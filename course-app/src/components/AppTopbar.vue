<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { getLesson } from '../data/lessons'
import { useUi } from '../composables/useUi'

const route = useRoute()
const { toggleNav } = useUi()

const progress = ref(0)

function updateProgress() {
  const scrollable = document.documentElement.scrollHeight - window.innerHeight
  progress.value = scrollable > 0 ? Math.min(100, Math.max(0, (window.scrollY / scrollable) * 100)) : 0
}

onMounted(() => {
  window.addEventListener('scroll', updateProgress, { passive: true })
  updateProgress()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateProgress)
})

watch(
  () => route.fullPath,
  async () => {
    await nextTick()
    updateProgress()
  },
)

const crumb = computed(() => {
  if (route.name === 'home') {
    return { eyebrow: 'Огляд', title: 'Персональний курс' }
  }
  if (route.name === 'glossary') {
    return { eyebrow: 'Довідник', title: 'Словничок термінів' }
  }
  if (route.name === 'lesson') {
    const lesson = getLesson(route.params.slug)
    return lesson
      ? { eyebrow: `Заняття ${lesson.number}`, title: lesson.title }
      : { eyebrow: 'Заняття', title: '' }
  }
  return { eyebrow: '', title: '' }
})
</script>

<template>
  <header class="topbar">
    <div class="topbar__inner">
      <button type="button" class="topbar__menu" aria-label="Відкрити меню" @click="toggleNav">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
        </svg>
        <span>Меню</span>
      </button>

      <div class="topbar__crumb">
        <span class="topbar__eyebrow">{{ crumb.eyebrow }}</span>
        <span class="topbar__title">{{ crumb.title }}</span>
      </div>

      <RouterLink to="/glossary" class="topbar__gloss" aria-label="Словничок">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="10.8" cy="10.8" r="6.2" stroke="currentColor" stroke-width="1.5" />
          <path d="m15.6 15.6 4.1 4.1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        </svg>
        <span>Словничок</span>
      </RouterLink>
    </div>
    <div class="topbar__progress">
      <span class="topbar__progress-fill" :style="{ width: `${progress}%` }" />
    </div>
  </header>
</template>
