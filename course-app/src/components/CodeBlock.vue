<script setup>
import { computed, ref } from 'vue'
import hljs from 'highlight.js/lib/core'
import python from 'highlight.js/lib/languages/python'
import powershell from 'highlight.js/lib/languages/powershell'
import bash from 'highlight.js/lib/languages/bash'

hljs.registerLanguage('python', python)
hljs.registerLanguage('powershell', powershell)
hljs.registerLanguage('bash', bash)

const props = defineProps({
  code: { type: String, required: true },
  lang: { type: String, default: 'text' },
})

const labels = {
  python: 'Python',
  powershell: 'PowerShell',
  bash: 'Shell',
  text: 'Текст',
}

const copied = ref(false)

const highlighted = computed(() => {
  if (!hljs.getLanguage(props.lang)) {
    return props.code.replace(/[&<>]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[char])
  }
  return hljs.highlight(props.code, { language: props.lang, ignoreIllegals: true }).value
})

async function copy() {
  try {
    await navigator.clipboard.writeText(props.code)
  } catch {
    const area = document.createElement('textarea')
    area.value = props.code
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    document.execCommand('copy')
    area.remove()
  }
  copied.value = true
  setTimeout(() => {
    copied.value = false
  }, 1600)
}
</script>

<template>
  <figure class="code-card">
    <figcaption class="code-card__bar">
      <span class="code-card__lang">{{ labels[lang] || lang }}</span>
      <button type="button" class="code-card__copy" @click="copy">
        {{ copied ? 'Скопійовано' : 'Копіювати' }}
      </button>
    </figcaption>
    <pre class="code-card__pre"><code class="hljs" v-html="highlighted"></code></pre>
  </figure>
</template>
