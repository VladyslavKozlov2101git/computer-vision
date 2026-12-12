<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import ContentBlock from '../components/ContentBlock.vue'
import { getLesson, lessons } from '../data/lessons'
import { glossary, glossaryById, termLabel } from '../data/glossary'
import { useUi } from '../composables/useUi'
import { useProgress } from '../composables/useProgress'

const route = useRoute()
const { openGloss } = useUi()
const { isDone, toggleDone } = useProgress()

const activeTab = ref('theory')
const activeSection = ref('')

const lesson = computed(() => getLesson(route.params.slug))
const blocks = computed(() => (lesson.value ? lesson.value[activeTab.value] : []))
const outline = computed(() => blocks.value.filter((block) => block.type === 'h2'))
const keyTerms = computed(() => {
  if (!lesson.value) return []
  const content = JSON.stringify({
    theory: lesson.value.theory,
    practice: lesson.value.practice,
  })
  const seen = new Set()
  for (const match of content.matchAll(/\{\{\s*([a-z0-9-]+)/g)) {
    seen.add(match[1])
  }
  return [...seen].map((id) => glossaryById[id]).filter(Boolean)
})
const lessonIndex = computed(() =>
  lesson.value ? lessons.findIndex((item) => item.slug === lesson.value.slug) : -1,
)
const prevLesson = computed(() =>
  lessonIndex.value > 0 ? lessons[lessonIndex.value - 1] : null,
)
const nextLesson = computed(() =>
  lessonIndex.value >= 0 && lessonIndex.value < lessons.length - 1
    ? lessons[lessonIndex.value + 1]
    : null,
)

function updateActiveSection() {
  const headings = Array.from(
    document.querySelectorAll('.lesson-body__main .section-title'),
  )
  let current = headings[0]?.id || ''
  for (const heading of headings) {
    if (heading.getBoundingClientRect().top <= 170) current = heading.id
  }
  activeSection.value = current
}

function scrollTo(id) {
  const target = document.getElementById(id)
  if (!target) return
  target.scrollIntoView({ behavior: 'smooth', block: 'start' })
  activeSection.value = id
}

function selectTab(tab) {
  if (activeTab.value === tab) return
  activeTab.value = tab
  nextTick(() => {
    const firstSection = outline.value[0]
    if (firstSection) {
      scrollTo(firstSection.id)
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    updateActiveSection()
  })
}

watch(
  () => route.params.slug,
  () => {
    activeTab.value = 'theory'
  },
)

watch(activeTab, async () => {
  await nextTick()
  updateActiveSection()
})

onMounted(() => {
  window.addEventListener('scroll', updateActiveSection, { passive: true })
  updateActiveSection()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateActiveSection)
})
</script>

<template>
  <article v-if="lesson" class="lesson">
    <header class="lesson-hero">
      <div class="lesson-hero__meta">
        <span class="eyebrow">{{ lesson.eyebrow }}</span>
        <span class="lesson-hero__time">{{ lesson.time }}</span>
      </div>
      <h1 class="lesson-hero__title">{{ lesson.title }}</h1>
      <p class="lesson-hero__sub">{{ lesson.subtitle }}</p>
      <div class="lesson-hero__tags">
        <span v-for="tag in lesson.tags" :key="tag" class="tag">{{ tag }}</span>
        <span class="lesson-hero__source">{{ lesson.source }}</span>
      </div>
    </header>

    <div class="lesson-tabs">
      <div class="lesson-tabs__buttons" role="tablist" aria-label="Розділи заняття">
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'theory'"
          :class="{ 'is-active': activeTab === 'theory' }"
          @click="selectTab('theory')"
        >
          Теорія
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="activeTab === 'practice'"
          :class="{ 'is-active': activeTab === 'practice' }"
          @click="selectTab('practice')"
        >
          Практика
        </button>
      </div>
      <span class="lesson-tabs__hint">
        {{ activeTab === 'theory' ? 'Концепції, квіз і джерела' : 'Кроки, код і чекліст' }}
      </span>
    </div>

    <div class="lesson-body">
      <div class="lesson-body__main">
        <ContentBlock
          v-for="(block, index) in blocks"
          :key="`${activeTab}-${index}`"
          :block="block"
          :storage-key="`${lesson.slug}:${activeTab}`"
        />

        <div class="lesson-status" :class="{ 'lesson-status--done': isDone(lesson.slug) }">
          <div class="lesson-status__copy">
            <span class="aside-label">Статус заняття</span>
            <p v-if="isDone(lesson.slug)">
              Заняття позначене як пройдене — воно враховане в прогресі курсу.
            </p>
            <p v-else>Завершили теорію та практику? Позначте заняття пройденим.</p>
          </div>
          <button
            type="button"
            class="button"
            :class="isDone(lesson.slug) ? 'button--ghost' : 'button--primary'"
            @click="toggleDone(lesson.slug)"
          >
            {{ isDone(lesson.slug) ? 'Скасувати позначку' : 'Позначити пройденим' }}
          </button>
        </div>

        <nav v-if="prevLesson || nextLesson" class="lesson-pager" aria-label="Навігація заняттями">
          <RouterLink
            v-if="prevLesson"
            :to="`/lesson/${prevLesson.slug}`"
            class="pager-link"
          >
            <span>← Попереднє</span>
            <strong>{{ prevLesson.number }} · {{ prevLesson.title }}</strong>
          </RouterLink>
          <span v-else />
          <RouterLink
            v-if="nextLesson"
            :to="`/lesson/${nextLesson.slug}`"
            class="pager-link pager-link--next"
          >
            <span>Наступне →</span>
            <strong>{{ nextLesson.number }} · {{ nextLesson.title }}</strong>
          </RouterLink>
        </nav>
      </div>

      <aside class="lesson-aside">
        <div class="aside-card">
          <span class="aside-label">На цій сторінці</span>
          <nav class="aside-toc">
            <button
              v-for="item in outline"
              :key="item.id"
              type="button"
              class="aside-toc__item"
              :class="{ 'is-active': activeSection === item.id }"
              @click="scrollTo(item.id)"
            >
              <span class="aside-toc__num">{{ item.num }}</span>
              <span>{{ item.text }}</span>
            </button>
          </nav>
        </div>

        <div class="aside-card">
          <span class="aside-label">Ключові терміни</span>
          <div class="chip-row">
            <button
              v-for="term in keyTerms.slice(0, 10)"
              :key="term.id"
              type="button"
              class="chip chip--button"
              @click="openGloss(term.id)"
            >
              {{ termLabel(term) }}
            </button>
          </div>
          <RouterLink to="/glossary" class="aside-link">
            Усі {{ glossary.length }} термінів →
          </RouterLink>
        </div>
      </aside>
    </div>
  </article>

  <div v-else class="not-found">
    <span class="eyebrow">404</span>
    <h1>Заняття не знайдено</h1>
    <p>Можливо, посилання застаріле. Поверніться до огляду курсу.</p>
    <RouterLink to="/" class="button button--primary">До огляду</RouterLink>
  </div>
</template>
