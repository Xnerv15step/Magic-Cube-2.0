<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { useTimer } from '../composables/useTimer'
import { generateScramble } from '../services/scramble'
import { formatTime } from '../services/timer'
import { usePractice } from '../composables/usePractice'
import { useToast } from '../composables/useToast'

const { state, elapsed, start, stop } = useTimer()
const { show, copy } = useToast()
const { data, activeSession, ready, selectSession, recordSolve } = usePractice()
const scramble = ref(generateScramble())
const display = computed(() => formatTime(elapsed.value))
const running = computed(() => state.value === 'running')
const timerButton = ref<HTMLButtonElement | null>(null)
let sessionAtStart = activeSession.value.id
function toggleTimer() {
  if (running.value) {
    const duration = stop()
    const time = formatTime(duration)
    // 先保存本次打亂與場次，再切換下一個打亂；無法儲存仍保留本次時間。
    void recordSolve(duration, scramble.value, sessionAtStart)
    show('完成時間：' + time, time)
    scramble.value = generateScramble()
  } else {
    sessionAtStart = activeSession.value.id
    start()
  }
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
// 尚未停止的計時不作為成績；離開時確認是否放棄。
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
  <div class="practice-controls">
    <label for="timer-session">練習場次</label>
    <select
      id="timer-session"
      :value="activeSession.id"
      :disabled="running || !ready"
      @change="selectSession(($event.target as HTMLSelectElement).value)"
    >
      <option v-for="session in data.sessions" :key="session.id" :value="session.id">
        {{ session.name }}
      </option>
    </select>
    <RouterLink to="/history">查看練習紀錄</RouterLink>
  </div>
  <section class="timer-container" :class="{ 'timer-running': running }" aria-label="計時器">
    <div class="timer-display" id="main-timer" aria-label="經過時間">{{ display }}</div>
    <button ref="timerButton" class="timer-button" type="button" @click="toggleTimer">
      {{ running ? '停止' : state === 'stopped' ? '重新開始' : '開始計時 (Space)' }}
    </button>
  </section>
</template>
