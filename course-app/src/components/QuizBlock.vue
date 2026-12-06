<script setup>
import { ref } from 'vue'
import RichText from './RichText.vue'

defineProps({
  items: { type: Array, required: true },
})

const open = ref([])

function toggle(index) {
  open.value = open.value.includes(index)
    ? open.value.filter((i) => i !== index)
    : [...open.value, index]
}
</script>

<template>
  <div class="quiz">
    <div v-for="(item, index) in items" :key="index" class="quiz__item">
      <div class="quiz__head">
        <span class="quiz__num">{{ String(index + 1).padStart(2, '0') }}</span>
        <p class="quiz__question"><RichText :text="item.q" /></p>
        <button
          type="button"
          class="quiz__toggle"
          :aria-expanded="open.includes(index)"
          @click="toggle(index)"
        >
          {{ open.includes(index) ? 'Згорнути' : 'Відповідь' }}
        </button>
      </div>
      <div v-if="open.includes(index)" class="quiz__answer">
        <span class="quiz__answer-label">Відповідь</span>
        <p><RichText :text="item.a" /></p>
      </div>
    </div>
  </div>
</template>
