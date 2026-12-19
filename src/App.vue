<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import AppIcon from './components/AppIcon.vue'
import { providePractice } from './composables/usePractice'
import { provideToast } from './composables/useToast'
import { readSetting, writeSetting } from './utils/storage'

const NotationPanel = defineAsyncComponent(() => import('./components/NotationPanel.vue'))
const { toast, copy, dismiss } = provideToast()
const { error, pending, busy, retryPending } = providePractice()
// 預設淺色，保留已選擇的深色偏好，不依作業系統覆寫。
const dark = ref(readSetting('theme') === 'dark')
const notationOpen = ref(false)
const mainContent = ref<HTMLElement | null>(null)
const route = useRoute()
const categoryPaths = ['/f2l', '/oll', '/pll']
const inLibrary = computed(() => categoryPaths.includes(route.path))
const links = computed(() => [
  { to: '/', text: '計時器', icon: 'timer' as const, active: route.path === '/' },
  {
    to: inLibrary.value ? route.path : '/f2l',
    text: '公式庫',
    icon: 'library' as const,
    active: inLibrary.value,
  },
  {
    to: '/training',
    text: '公式訓練',
    icon: 'training' as const,
    active: route.path === '/training',
  },
  { to: '/history', text: '練習紀錄', icon: 'history' as const, active: route.path === '/history' },
  { to: '/guide', text: '學習指南', icon: 'guide' as const, active: route.path === '/guide' },
])
watch(
  () => route.path,
  () => {
    notationOpen.value = false
  },
)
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
    <a class="skip-link" href="#content-display" @click.prevent="mainContent?.focus()">略過導覽</a>
    <header class="app-header">
      <div class="header-inner">
        <RouterLink to="/" class="brand" aria-label="Magic Cube 計時首頁">
          <span class="brand-mark" aria-hidden="true"><i v-for="tile in 9" :key="tile"></i></span>
          <span class="brand-name">Magic Cube</span>
        </RouterLink>
        <nav class="navbar" aria-label="功能導覽">
          <RouterLink
            v-for="link in links"
            :key="link.text"
            :to="link.to"
            class="nav-button"
            :class="{ active: link.active }"
            :aria-current="link.active ? 'page' : undefined"
          >
            <AppIcon class="nav-icon" :name="link.icon" :size="21" />
            <span>{{ link.text }}</span>
          </RouterLink>
        </nav>
        <div class="header-actions">
          <button
            id="notation-toggle"
            class="icon-button"
            type="button"
            :aria-expanded="notationOpen"
            :aria-controls="notationOpen ? 'notation-panel' : undefined"
            aria-haspopup="dialog"
            @click="notationOpen = true"
          >
            <AppIcon name="help" :size="20" /><span class="header-action-label">轉法說明</span
            ><span class="sr-only mobile-label">轉法說明</span>
          </button>
          <button
            id="dark-mode-toggle"
            class="icon-button theme-button"
            type="button"
            :title="dark ? '切換淺色模式' : '切換深色模式'"
            :aria-label="dark ? '切換淺色模式' : '切換深色模式'"
            :aria-pressed="dark"
            @click="dark = !dark"
          >
            <AppIcon :name="dark ? 'sun' : 'moon'" :size="20" />
          </button>
        </div>
      </div>
    </header>
    <main id="content-display" ref="mainContent" class="main-content" tabindex="-1">
      <div v-if="error || pending.length" class="storage-warning" role="alert">
        <div>
          <span v-if="error">{{ error }}</span>
          <span v-if="pending.length"> {{ pending.length }} 筆成績尚未儲存，請勿關閉頁面。</span>
        </div>
        <button class="small-button" type="button" :disabled="busy" @click="retryPending">
          重試儲存
        </button>
      </div>
      <RouterView />
    </main>
    <NotationPanel v-if="notationOpen" @close="notationOpen = false" />
    <div v-if="toast" class="copy-toast" role="status">
      <span>{{ toast.message }}</span>
      <button
        v-if="toast.copyValue"
        type="button"
        class="toast-action"
        @click="copy(toast.copyValue, '再次複製成功！')"
      >
        <AppIcon name="copy" :size="16" /> 複製
      </button>
      <button type="button" class="toast-action" aria-label="關閉提示" @click="dismiss">
        <AppIcon name="close" :size="18" />
      </button>
    </div>
  </div>
</template>
