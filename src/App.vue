<script setup lang="ts">
import { defineAsyncComponent, onMounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { providePractice } from './composables/usePractice'
import { provideToast } from './composables/useToast'
import { readSetting, writeSetting } from './utils/storage'
const NotationPanel = defineAsyncComponent(() => import('./components/NotationPanel.vue'))

const { toast, copy, dismiss } = provideToast()
const { error, pending, busy, retryPending } = providePractice()
const dark = ref(readSetting('theme') === 'dark')
const notationOpen = ref(false)
const route = useRoute()
watch(
  () => route.path,
  () => {
    notationOpen.value = false
  },
)
const links = [
  { to: '/', text: '首頁' },
  { to: '/f2l', text: 'F2L 公式庫' },
  { to: '/oll', text: 'OLL 公式庫' },
  { to: '/pll', text: 'PLL 公式庫' },
  { to: '/training', text: '公式訓練' },
  { to: '/history', text: '練習紀錄' },
  { to: '/guide', text: '學習指南' },
]
function applyTheme() {
  document.body.classList.toggle('dark-mode', dark.value)
}
onMounted(applyTheme)
watch(dark, (isDark) => {
  applyTheme()
  writeSetting('theme', isDark ? 'dark' : 'light')
})
</script>
<template>
  <div class="app-container">
    <main class="main-content">
      <h1>CFOP 公式庫</h1>
      <nav class="navbar" aria-label="功能導覽">
        <RouterLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="nav-button"
          exact-active-class="active"
          >{{ link.text }}</RouterLink
        >
        <button id="dark-mode-toggle" type="button" :aria-pressed="dark" @click="dark = !dark">
          切換{{ dark ? '淺色' : '深色' }}模式
        </button>
        <button
          id="notation-toggle"
          class="nav-button"
          type="button"
          :aria-expanded="notationOpen"
          aria-controls="notation-panel"
          @click="notationOpen = !notationOpen"
        >
          {{ notationOpen ? '收合說明' : '轉法說明' }}
        </button>
      </nav>
      <div v-if="error || pending.length" class="storage-warning" role="alert">
        <span v-if="error">{{ error }}</span>
        <span v-if="pending.length"> {{ pending.length }} 筆成績尚未儲存，請勿關閉頁面。</span>
        <button class="small-button" type="button" :disabled="busy" @click="retryPending">
          重試儲存
        </button>
      </div>
      <section id="content-display" class="content"><RouterView /></section>
    </main>
    <NotationPanel v-if="notationOpen" :open="notationOpen" />
    <div v-if="toast" class="copy-toast" role="status">
      <span>{{ toast.message }}</span>
      <button
        v-if="toast.copyValue"
        type="button"
        class="toast-action"
        @click="copy(toast.copyValue, '再次複製成功！')"
      >
        複製
      </button>
      <button type="button" class="toast-action" aria-label="關閉提示" @click="dismiss">×</button>
    </div>
  </div>
</template>
