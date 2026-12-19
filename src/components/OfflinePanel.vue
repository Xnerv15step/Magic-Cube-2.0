<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { disableOffline, enableOffline, offlineState, type OfflineState } from '../services/offline'

const state = ref<OfflineState | 'checking'>('checking')
const busy = ref(false)
const message = ref('')
let interval: number | undefined
async function refresh() {
  if (busy.value) return
  try {
    state.value = await offlineState()
  } catch {
    state.value = 'incomplete'
  }
}
async function toggle() {
  if (busy.value) return
  busy.value = true
  message.value = ''
  try {
    if (state.value === 'ready') {
      await disableOffline()
      message.value = '已清除離線檔案；練習資料仍保留。'
    } else {
      state.value = 'downloading'
      await enableOffline()
      message.value = '完整離線資源已下載，可以在斷線後重新開啟本站。'
    }
  } catch (error) {
    message.value = error instanceof Error ? error.message : '離線設定失敗，請稍後重試。'
  } finally {
    busy.value = false
    await refresh()
  }
}
onMounted(() => {
  void refresh()
  interval = window.setInterval(() => void refresh(), 5000)
})
onUnmounted(() => window.clearInterval(interval))
</script>

<template>
  <section class="guide-section" aria-labelledby="offline-title">
    <h2 id="offline-title">離線使用</h2>
    <p>下載完整網站及原始情境圖片（約 5 MB），沒有網路時仍可查公式、計時、訓練和備份資料。</p>
    <p>僅限目前瀏覽器與網址。資源會保留在此裝置；清除網站資料可能移除離線檔案與紀錄。</p>
    <p v-if="state === 'ready'" role="status">離線資源已就緒。</p>
    <p v-else-if="state === 'unsupported'">目前環境不支援離線下載，請使用 HTTPS 正式網站。</p>
    <p v-else-if="state === 'checking'">正在檢查離線資源…</p>
    <p v-else-if="state === 'downloading'" role="status">正在下載離線資源，請保持網路連線…</p>
    <p v-else-if="state === 'incomplete'">離線資源不完整，請重新下載。</p>
    <p v-else>尚未下載離線資源。</p>
    <button
      v-if="state !== 'unsupported'"
      type="button"
      class="small-button"
      :disabled="busy || state === 'checking'"
      @click="toggle"
    >
      {{ state === 'ready' ? '清除離線下載' : busy ? '下載中…' : '下載離線資源' }}
    </button>
    <p v-if="message" class="guide-feedback" role="status">{{ message }}</p>
    <p>有新版時，連線後瀏覽器會在背景準備更新；請完成練習後關閉所有本站分頁，再重新開啟。</p>
  </section>
</template>
