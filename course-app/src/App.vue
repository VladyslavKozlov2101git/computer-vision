<script setup>
import { watch } from 'vue'
import { useRoute } from 'vue-router'
import AppRail from './components/AppRail.vue'
import AppTopbar from './components/AppTopbar.vue'
import GlossaryDrawer from './components/GlossaryDrawer.vue'
import { useUi } from './composables/useUi'

const route = useRoute()
const { closeNav, closeGloss } = useUi()

watch(
  () => route.fullPath,
  () => {
    closeNav()
    closeGloss()
  },
)
</script>

<template>
  <div class="app-shell">
    <AppRail />
    <div class="app-main">
      <AppTopbar />
      <main class="app-content">
        <router-view />
      </main>
    </div>
    <GlossaryDrawer />
  </div>
</template>
