<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import RichText from './RichText.vue'

const props = defineProps({
  items: { type: Array, required: true },
  storageKey: { type: String, default: 'checklist' },
})

const checked = ref(props.items.map(() => false))
const storageName = `cv-atlas:check:${props.storageKey}`

onMounted(() => {
  try {
    const raw = localStorage.getItem(storageName)
    if (!raw) return
    const saved = JSON.parse(raw)
    if (Array.isArray(saved)) {
      checked.value = props.items.map((_, index) => Boolean(saved[index]))
    }
  } catch {
    /* ignore malformed storage */
  }
})

watch(
  checked,
  (value) => {
    try {
      localStorage.setItem(storageName, JSON.stringify(value))
    } catch {
      /* storage may be unavailable */
    }
  },
  { deep: true },
)

const done = computed(() => checked.value.filter(Boolean).length)
</script>

<template>
  <div class="checklist">
    <div class="checklist__bar">
      <span class="checklist__label">Прогрес чекліста</span>
      <span class="checklist__count">{{ done }} / {{ items.length }}</span>
    </div>
    <div class="checklist__track">
      <span class="checklist__fill" :style="{ width: `${(done / items.length) * 100}%` }" />
    </div>
    <label
      v-for="(item, index) in items"
      :key="index"
      class="check-item"
      :class="{ 'check-item--done': checked[index] }"
    >
      <input
        v-model="checked[index]"
        type="checkbox"
        class="check-item__input"
      />
      <span class="check-item__box" aria-hidden="true" />
      <span class="check-item__text"><RichText :text="item" /></span>
    </label>
  </div>
</template>
