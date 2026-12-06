import { createRouter, createWebHashHistory } from 'vue-router'
import HomeView from './views/HomeView.vue'
import LessonView from './views/LessonView.vue'
import GlossaryView from './views/GlossaryView.vue'

const routes = [
  { path: '/', name: 'home', component: HomeView },
  { path: '/lesson/:slug', name: 'lesson', component: LessonView },
  { path: '/glossary', name: 'glossary', component: GlossaryView },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    return { top: 0 }
  },
})

export default router
