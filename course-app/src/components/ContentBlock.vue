<script setup>
import RichText from './RichText.vue'
import CodeBlock from './CodeBlock.vue'
import QuizBlock from './QuizBlock.vue'
import ChecklistBlock from './ChecklistBlock.vue'
import HyperLab from './HyperLab.vue'

defineProps({
  block: { type: Object, required: true },
  storageKey: { type: String, default: 'lesson' },
})
</script>

<template>
  <h2 v-if="block.type === 'h2'" :id="block.id" class="section-title" tabindex="-1">
    <span v-if="block.num" class="section-title__num">{{ block.num }}</span>
    <span>{{ block.text }}</span>
  </h2>

  <h3 v-else-if="block.type === 'h3'" class="sub-title">
    <RichText :text="block.text" />
  </h3>

  <p v-else-if="block.type === 'p'" class="body-text">
    <RichText :text="block.text" />
  </p>

  <ul v-else-if="block.type === 'ul'" class="body-list">
    <li v-for="(item, index) in block.items" :key="index"><RichText :text="item" /></li>
  </ul>

  <ol v-else-if="block.type === 'ol'" class="body-list body-list--ordered">
    <li v-for="(item, index) in block.items" :key="index"><RichText :text="item" /></li>
  </ol>

  <aside
    v-else-if="block.type === 'callout'"
    class="callout"
    :class="`callout--${block.tone || 'note'}`"
  >
    <span class="callout__label">{{ block.title }}</span>
    <p class="callout__text"><RichText :text="block.text" /></p>
  </aside>

  <CodeBlock v-else-if="block.type === 'code'" :code="block.code" :lang="block.lang || 'text'" />

  <QuizBlock v-else-if="block.type === 'quiz'" :items="block.items" />

  <ChecklistBlock
    v-else-if="block.type === 'checklist'"
    :items="block.items"
    :storage-key="storageKey"
  />

  <div v-else-if="block.type === 'table'" class="table-wrap">
    <table class="data-table">
      <thead>
        <tr>
          <th v-for="(cell, index) in block.head" :key="index">{{ cell }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, rowIndex) in block.rows" :key="rowIndex">
          <td v-for="(cell, cellIndex) in row" :key="cellIndex"><RichText :text="cell" /></td>
        </tr>
      </tbody>
    </table>
  </div>

  <figure v-else-if="block.type === 'figure'" class="figure">
    <!-- svg — статичний рядок із data/figures.js, не користувацький ввід -->
    <div class="figure__art" role="img" :aria-label="block.caption" v-html="block.svg" />
    <figcaption class="figure__caption"><RichText :text="block.caption" /></figcaption>
  </figure>

  <HyperLab v-else-if="block.type === 'hyperlab'" />

  <div v-else-if="block.type === 'divider'" class="rule-divider" />
</template>
