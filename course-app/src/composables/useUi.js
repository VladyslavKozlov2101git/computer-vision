import { reactive } from 'vue'

const state = reactive({
  navOpen: false,
  glossTerm: null,
})

export function useUi() {
  function toggleNav() {
    state.navOpen = !state.navOpen
  }

  function closeNav() {
    state.navOpen = false
  }

  function openGloss(termId) {
    if (!termId) return
    state.glossTerm = termId
  }

  function closeGloss() {
    state.glossTerm = null
  }

  return { state, toggleNav, closeNav, openGloss, closeGloss }
}
