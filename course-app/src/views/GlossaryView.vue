<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { categories, getRelated, glossary, glossaryById, termLabel } from '../data/glossary'
import { lessons } from '../data/lessons'
import { useUi } from '../composables/useUi'

const route = useRoute()
const { openGloss } = useUi()

const search = ref('')
const activeCategory = ref('all')
const openIds = ref([])

const filtered = computed(() => {
  const query = search.value.trim().toLowerCase()
  return glossary.filter((entry) => {
    if (activeCategory.value !== 'all' && entry.category !== activeCategory.value) return false
    if (!query) return true
    const haystack = [
      entry.term,
      entry.uk,
      entry.short,
      entry.definition,
      ...(entry.aliases || []),
    ]
      .join(' ')
      .toLowerCase()
    return haystack.includes(query)
  })
})

const groups = computed(() =>
  categories
    .map((category) => ({
      ...category,
      terms: filtered.value.filter((entry) => entry.category === category.id),
    }))
    .filter((group) => group.terms.length > 0),
)

const hasFilters = computed(() => search.value.trim() !== '' || activeCategory.value !== 'all')

function toggle(id) {
  openIds.value = openIds.value.includes(id)
    ? openIds.value.filter((item) => item !== id)
    : [...openIds.value, id]
}

function resetFilters() {
  search.value = ''
  activeCategory.value = 'all'
}

function lessonFor(number) {
  return lessons.find((lesson) => Number(lesson.number) === number)
}

function revealTerm(term) {
  if (!term || !glossaryById[term]) return
  if (!openIds.value.includes(term)) openIds.value = [...openIds.value, term]
  nextTick(() => {
    document
      .getElementById(`term-${term}`)
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })
}

watch(
  () => route.query.term,
  (term) => {
    if (term) revealTerm(term)
  },
)

onMounted(() => {
  if (route.query.term) revealTerm(route.query.term)
})
</script>

<template>
  <div class="glossary">
    <header class="glossary-hero">
      <span class="eyebrow">Довідник</span>
      <h1 class="glossary-hero__title">Словничок</h1>
      <p class="glossary-hero__lead">
        {{ glossary.length }} понять курсу в одному місці. Кожен термін у текстах занять
        підкреслений пунктиром — наведіть для короткого визначення або клікніть, щоб відкрити
        повну картку.
      </p>
    </header>

    <div class="glossary-controls">
      <label class="search-field">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="10.8" cy="10.8" r="6.2" stroke="currentColor" stroke-width="1.5" />
          <path d="m15.6 15.6 4.1 4.1" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
        </svg>
        <input
          v-model="search"
          type="search"
          placeholder="Пошук: loss, mAP, витік, backbone…"
          aria-label="Пошук термінів"
        />
        <button
          v-if="search"
          type="button"
          class="search-field__clear"
          aria-label="Очистити пошук"
          @click="search = ''"
        >
          ×
        </button>
      </label>

      <div class="filter-row">
        <button
          type="button"
          class="filter-chip"
          :class="{ 'is-active': activeCategory === 'all' }"
          @click="activeCategory = 'all'"
        >
          Усі
          <span>{{ glossary.length }}</span>
        </button>
        <button
          v-for="category in categories"
          :key="category.id"
          type="button"
          class="filter-chip"
          :class="{ 'is-active': activeCategory === category.id }"
          @click="activeCategory = category.id"
        >
          {{ category.label }}
          <span>{{ glossary.filter((entry) => entry.category === category.id).length }}</span>
        </button>
      </div>

      <div class="glossary-meta">
        <span>Знайдено {{ filtered.length }} із {{ glossary.length }}</span>
        <button v-if="hasFilters" type="button" class="glossary-reset" @click="resetFilters">
          Скинути фільтри
        </button>
      </div>
    </div>

    <div v-if="groups.length" class="glossary-groups">
      <section v-for="group in groups" :key="group.id" class="gloss-group">
        <div class="gloss-group__head">
          <h2>{{ group.label }}</h2>
          <p>{{ group.note }}</p>
        </div>

        <div class="gloss-grid">
          <article
            v-for="entry in group.terms"
            :id="`term-${entry.id}`"
            :key="entry.id"
            class="gloss-card"
            :class="{ 'is-open': openIds.includes(entry.id) }"
          >
            <button
              type="button"
              class="gloss-card__head"
              :aria-expanded="openIds.includes(entry.id)"
              @click="toggle(entry.id)"
            >
              <span class="gloss-card__code">{{ entry.code }}</span>
              <span class="gloss-card__names">
                <span class="gloss-card__term">{{ entry.term }}</span>
                <span class="gloss-card__uk">{{ entry.uk }}</span>
              </span>
              <span class="gloss-card__toggle" aria-hidden="true">
                {{ openIds.includes(entry.id) ? '−' : '+' }}
              </span>
            </button>

            <p class="gloss-card__short">{{ entry.short }}</p>

            <div v-if="openIds.includes(entry.id)" class="gloss-card__full">
              <p class="gloss-card__def">{{ entry.definition }}</p>

              <div v-if="entry.aliases?.length" class="gloss-card__row">
                <span class="aside-label">Синоніми</span>
                <div class="chip-row">
                  <span v-for="alias in entry.aliases" :key="alias" class="chip chip--static">
                    {{ alias }}
                  </span>
                </div>
              </div>

              <div v-if="getRelated(entry).length" class="gloss-card__row">
                <span class="aside-label">Пов’язані</span>
                <div class="chip-row">
                  <button
                    v-for="related in getRelated(entry)"
                    :key="related.id"
                    type="button"
                    class="chip chip--button"
                    @click="openGloss(related.id)"
                  >
                    {{ termLabel(related) }}
                  </button>
                </div>
              </div>

              <div v-if="entry.lessons?.length" class="gloss-card__row">
                <span class="aside-label">Заняття</span>
                <div class="chip-row">
                  <template v-for="number in entry.lessons" :key="number">
                    <RouterLink
                      v-if="lessonFor(number)"
                      :to="`/lesson/${lessonFor(number).slug}`"
                      class="chip chip--link"
                    >
                      {{ number }}
                    </RouterLink>
                    <span v-else class="chip chip--static">{{ number }}</span>
                  </template>
                </div>
              </div>

              <button
                type="button"
                class="gloss-card__drawer"
                @click="openGloss(entry.id)"
              >
                Відкрити в панелі →
              </button>
            </div>
          </article>
        </div>
      </section>
    </div>

    <div v-else class="glossary-empty">
      <span class="eyebrow">Немає збігів</span>
      <h2>Нічого не знайдено</h2>
      <p>Спробуйте інший запит або скиньте фільтри.</p>
      <button type="button" class="button button--ghost" @click="resetFilters">
        Скинути фільтри
      </button>
    </div>
  </div>
</template>
