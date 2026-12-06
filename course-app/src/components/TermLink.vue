<script setup>
import { computed, ref } from 'vue'
import { glossaryById } from '../data/glossary'
import { useUi } from '../composables/useUi'

const props = defineProps({
  id: { type: String, required: true },
  label: { type: String, default: '' },
})

const { openGloss } = useUi()
const show = ref(false)

const entry = computed(() => glossaryById[props.id])
const display = computed(
  () => props.label || entry.value?.uk || entry.value?.term || props.id,
)

function handleClick() {
  show.value = false
  openGloss(props.id)
}
</script>

<template>
  <button
    v-if="entry"
    type="button"
    class="term-link"
    :aria-label="`Термін «${display}». Відкрити визначення`"
    @mouseenter="show = true"
    @mouseleave="show = false"
    @focus="show = true"
    @blur="show = false"
    @click="handleClick"
  >
    <span class="term-link__label">{{ display }}</span>
    <span v-if="show" class="term-tip" role="tooltip">
      <span class="term-tip__code">{{ entry.code }}</span>
      <span class="term-tip__term">
        {{ entry.term }}
        <em v-if="entry.uk && entry.uk !== entry.term">· {{ entry.uk }}</em>
      </span>
      <span class="term-tip__short">{{ entry.short }}</span>
      <span class="term-tip__more">Клік — повне визначення →</span>
    </span>
  </button>
  <span v-else class="term-link term-link--plain">{{ display }}</span>
</template>
