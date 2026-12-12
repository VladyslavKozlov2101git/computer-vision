<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { categories, getRelated, glossaryById, termLabel } from '../data/glossary'
import { lessons } from '../data/lessons'
import { useUi } from '../composables/useUi'

const { state, openGloss, closeGloss } = useUi()
const closeBtn = ref(null)
const bodyRef = ref(null)

const entry = computed(() => (state.glossTerm ? glossaryById[state.glossTerm] : null))
const category = computed(() => categories.find((item) => item.id === entry.value?.category))
const related = computed(() => (entry.value ? getRelated(entry.value) : []))

function lessonFor(number) {
  return lessons.find((lesson) => Number(lesson.number) === number)
}

function handleKey(event) {
  if (event.key === 'Escape' && state.glossTerm) closeGloss()
}

watch(
  () => state.glossTerm,
  async (term) => {
    if (term) {
      document.body.style.overflow = 'hidden'
      await nextTick()
      if (bodyRef.value) bodyRef.value.scrollTop = 0
      closeBtn.value?.focus()
    } else {
      document.body.style.overflow = ''
    }
  },
)

onMounted(() => window.addEventListener('keydown', handleKey))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKey)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer">
      <div v-if="entry" class="drawer-shell">
        <div class="drawer-overlay" @click="closeGloss" />
        <aside
          class="drawer"
          role="dialog"
          aria-modal="true"
          :aria-label="`Термін ${entry.term}`"
        >
          <header class="drawer__head">
            <span class="drawer__code">{{ entry.code }}</span>
            <button
              ref="closeBtn"
              type="button"
              class="drawer__close"
              aria-label="Закрити словничок"
              @click="closeGloss"
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
              </svg>
            </button>
          </header>

          <div ref="bodyRef" class="drawer__body">
            <span v-if="category" class="drawer__cat">{{ category.label }}</span>
            <h2 class="drawer__term">{{ entry.term }}</h2>
            <p v-if="entry.uk && entry.uk !== entry.term" class="drawer__uk">{{ entry.uk }}</p>
            <p class="drawer__def">{{ entry.definition }}</p>

            <div v-if="entry.aliases?.length" class="drawer__block">
              <span class="drawer__label">Синоніми</span>
              <div class="chip-row">
                <span v-for="alias in entry.aliases" :key="alias" class="chip chip--static">{{ alias }}</span>
              </div>
            </div>

            <div v-if="related.length" class="drawer__block">
              <span class="drawer__label">Пов’язані терміни</span>
              <div class="chip-row">
                <button
                  v-for="item in related"
                  :key="item.id"
                  type="button"
                  class="chip chip--button"
                  @click="openGloss(item.id)"
                >
                  {{ termLabel(item) }}
                </button>
              </div>
            </div>

            <div v-if="entry.lessons?.length" class="drawer__block">
              <span class="drawer__label">Зустрічається в заняттях</span>
              <div class="chip-row">
                <template v-for="number in entry.lessons" :key="number">
                  <RouterLink
                    v-if="lessonFor(number)"
                    :to="`/lesson/${lessonFor(number).slug}`"
                    class="chip chip--link"
                  >
                    Заняття {{ lessonFor(number).number }}
                  </RouterLink>
                  <span v-else class="chip chip--static">Заняття {{ number }}</span>
                </template>
              </div>
            </div>
          </div>

          <footer class="drawer__foot">
            <RouterLink to="/glossary" class="button button--primary">Усі терміни</RouterLink>
            <span class="drawer__hint">Esc — закрити</span>
          </footer>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>
