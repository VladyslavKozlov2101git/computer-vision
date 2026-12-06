<script setup>
import { computed } from 'vue'
import TermLink from './TermLink.vue'

const props = defineProps({
  text: { type: String, default: '' },
})

const TOKEN =
  /\{\{\s*([a-z0-9-]+)\s*(?:\|\s*([^}]+?)\s*)?\}\}|\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/gi

function parse(text) {
  const parts = []
  let last = 0
  for (const match of text.matchAll(TOKEN)) {
    if (match.index > last) {
      parts.push({ type: 'text', text: text.slice(last, match.index) })
    }
    if (match[1]) {
      parts.push({ type: 'term', id: match[1], label: match[2] || '' })
    } else if (match[3]) {
      parts.push({ type: 'bold', text: match[3] })
    } else if (match[4]) {
      parts.push({ type: 'code', text: match[4] })
    } else if (match[5]) {
      parts.push({ type: 'link', text: match[5], href: match[6] })
    }
    last = match.index + match[0].length
  }
  if (last < text.length) {
    parts.push({ type: 'text', text: text.slice(last) })
  }
  return parts
}

const parts = computed(() => parse(props.text))
</script>

<template>
  <span class="rich-text">
    <template v-for="(part, index) in parts" :key="index">
      <TermLink v-if="part.type === 'term'" :id="part.id" :label="part.label" />
      <strong v-else-if="part.type === 'bold'"><RichText :text="part.text" /></strong>
      <code v-else-if="part.type === 'code'" class="inline-code">{{ part.text }}</code>
      <a v-else-if="part.type === 'link'" :href="part.href" target="_blank" rel="noopener noreferrer">{{
        part.text
      }}</a>
      <template v-else>{{ part.text }}</template>
    </template>
  </span>
</template>
