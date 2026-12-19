<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { useTimer } from '../composables/useTimer'
import { generateScramble } from '../services/scramble'
import { formatTime } from '../services/timer'
import { useToast } from '../composables/useToast'

const { state, elapsed, start, stop } = useTimer()
const { show, copy } = useToast()
const scramble = ref(generateScramble())
const display = computed(() => formatTime(elapsed.value))
const running = computed(() => state.value === 'running')
const timerButton = ref<HTMLButtonElement | null>(null)
function toggleTimer() {
  if (running.value) {
    const time = formatTime(stop())
    show('完成時間：' + time, time)
  } else start()
}

function handleKeydown(event: KeyboardEvent) {
  if (event.code !== 'Space' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
    return
  const target = event.target
  // 保留輸入、連結與其他按鈕的原生鍵盤操作；計時按鈕則直接使用快捷鍵。
  if (
    target instanceof HTMLElement &&
    target !== timerButton.value &&
    (target.isContentEditable ||
      target.closest('input, textarea, select, button, a, [role="button"]'))
  )
    return
  event.preventDefault()
  if (event.repeat) return
  toggleTimer()
}
onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleKeydown))
// 第一階段尚未儲存歷史成績；離開計時頁時先確認，避免意外丟失本次計時。
onBeforeRouteLeave(() => {
  if (!running.value) return true
  return window.confirm('目前正在計時，離開會取消本次計時。確定離開？')
})
</script>

<template>
  <div class="welcome-message">歡迎來到魔術方塊公式庫</div>
  <section class="scramble-container" aria-labelledby="scramble-heading">
    <h3 id="scramble-heading">隨機打亂練習</h3>
    <button
      id="current-scramble"
      type="button"
      class="scramble-text"
      title="點擊即可複製打亂公式"
      @click="copy(scramble, '打亂公式已複製！')"
    >
      {{ scramble }}
    </button>
    <button
      type="button"
      class="refresh-button"
      :disabled="running"
      @click="scramble = generateScramble()"
    >
      換一個打亂
    </button>
  </section>
  <section class="timer-container" :class="{ 'timer-running': running }" aria-label="計時器">
    <div class="timer-display" id="main-timer" aria-label="經過時間">{{ display }}</div>
    <button ref="timerButton" class="timer-button" type="button" @click="toggleTimer">
      {{ running ? '停止' : state === 'stopped' ? '重新開始' : '開始計時 (Space)' }}
    </button>
  </section>
</template>
