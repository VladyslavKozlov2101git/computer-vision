import { computed, reactive, watch } from 'vue'
import { roadmap } from '../data/lessons'

const STORAGE_KEY = 'cv-atlas:done'

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const saved = raw ? JSON.parse(raw) : []
    return Array.isArray(saved) ? saved.filter((slug) => typeof slug === 'string') : []
  } catch {
    return []
  }
}

const state = reactive({
  done: load(),
})

watch(
  () => [...state.done],
  (value) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
    } catch {
      /* storage may be unavailable */
    }
  },
)

export function useProgress() {
  const completedCount = computed(() => state.done.length)
  const totalCount = computed(() => roadmap.length)
  const percent = computed(() =>
    totalCount.value ? (completedCount.value / totalCount.value) * 100 : 0,
  )

  function isDone(slug) {
    return state.done.includes(slug)
  }

  function toggleDone(slug) {
    if (!slug) return
    state.done = state.done.includes(slug)
      ? state.done.filter((item) => item !== slug)
      : [...state.done, slug]
  }

  return { state, completedCount, totalCount, percent, isDone, toggleDone }
}
