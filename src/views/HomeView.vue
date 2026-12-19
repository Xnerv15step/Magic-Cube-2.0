<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { useTimer } from '../composables/useTimer'
import { generateScramble } from '../services/scramble'
import { formatTime, formatResult, inspectionPenalty, INSPECTION_LIMIT_MS } from '../services/timer'
import { usePractice } from '../composables/usePractice'
import { useToast } from '../composables/useToast'
import { readSetting, writeSetting } from '../utils/storage'

const { state, elapsed, penalty, beginInspection, start, stop, reset } = useTimer()
const { show, copy } = useToast()
const { data, activeSession, ready, selectSession, recordSolve } = usePractice()
const lengths = [10, 20, 25, 30]
const savedLength = Number(readSetting('scramble-length'))
const scrambleLength = ref(lengths.includes(savedLength) ? savedLength : 20)
const scramble = ref(generateScramble(scrambleLength.value))
const inspectionEnabled = ref(readSetting('inspection-enabled') === 'true')
const running = computed(() => state.value === 'running')
const inspecting = computed(() => state.value === 'inspecting')
const active = computed(() => running.value || inspecting.value)
const observedPenalty = computed(() => inspectionPenalty(elapsed.value))
const display = computed(() => {
  if (inspecting.value) {
    if (observedPenalty.value === 'plus2') return '+2'
    if (observedPenalty.value === 'dnf') return 'DNF'
    return String(Math.ceil((INSPECTION_LIMIT_MS - elapsed.value) / 1000))
  }
  return state.value === 'stopped' && penalty.value === 'dnf'
    ? 'DNF'
    : formatTime(
        elapsed.value + (state.value === 'stopped' && penalty.value === 'plus2' ? 2000 : 0),
      )
})
const inspectionMessage = computed(() => {
  if (observedPenalty.value === 'dnf') return '觀察超過限制，開始還原後將記為 DNF。'
  if (observedPenalty.value === 'plus2') return '觀察時間已達 15 秒，將加罰 2 秒。'
  if (elapsed.value >= 12_000) return '已觀察 12 秒，剩下不到 3 秒。'
  if (elapsed.value >= 8_000) return '已觀察 8 秒。'
  return '按空白鍵或開始還原按鈕，結束觀察並開始計時。'
})
const timerButton = ref<HTMLButtonElement | null>(null)
let sessionAtStart = activeSession.value.id

function nextScramble() {
  scramble.value = generateScramble(scrambleLength.value)
}
function setLength(event: Event) {
  if (active.value) return
  const selected = Number((event.target as HTMLSelectElement).value)
  if (!lengths.includes(selected)) return
  scrambleLength.value = selected
  writeSetting('scramble-length', String(selected))
  nextScramble()
}
watch(inspectionEnabled, (enabled) => writeSetting('inspection-enabled', String(enabled)))
function toggleTimer() {
  if (running.value) {
    const result = stop()
    const time = formatResult(result.durationMs, result.penalty)
    // 先捕捉場次、打亂及判定，再產生下一個打亂。
    void recordSolve(result, scramble.value, sessionAtStart)
    show('完成時間：' + time, time)
    nextScramble()
  } else if (inspecting.value) {
    start()
  } else {
    sessionAtStart = activeSession.value.id
    if (inspectionEnabled.value) beginInspection()
    else start()
  }
}
function cancelAttempt() {
  if (active.value && window.confirm('確定取消本次練習？取消後不會建立成績。')) {
    reset()
    timerButton.value?.focus()
  }
}
function handleKeydown(event: KeyboardEvent) {
  const target = event.target
  if (event.code !== 'Space' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
    return
  // 保留輸入、連結及其他按鈕的原生鍵盤操作。
  if (
    target instanceof HTMLElement &&
    target !== timerButton.value &&
    (target.isContentEditable ||
      target.closest('input, textarea, select, button, a, [role="button"]'))
  )
    return
  event.preventDefault()
  if (!event.repeat) toggleTimer()
}
function warnBeforeUnload(event: BeforeUnloadEvent) {
  if (active.value) {
    event.preventDefault()
    event.returnValue = ''
  }
}
onMounted(() => window.addEventListener('keydown', handleKeydown))
watch(active, (value) => {
  if (value) window.addEventListener('beforeunload', warnBeforeUnload)
  else window.removeEventListener('beforeunload', warnBeforeUnload)
})
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('beforeunload', warnBeforeUnload)
})
onBeforeRouteLeave(() => {
  if (!active.value) return true
  return window.confirm('目前正在觀察或計時，離開會取消本次練習。確定離開？')
})
</script>

<template>
  <div class="welcome-message">歡迎來到魔術方塊公式庫</div>
  <section class="scramble-container" aria-labelledby="scramble-heading">
    <h3 id="scramble-heading">隨機打亂練習</h3>
    <div class="practice-controls">
      <label for="scramble-length">打亂步數</label>
      <select id="scramble-length" :value="scrambleLength" :disabled="active" @change="setLength">
        <option v-for="length in lengths" :key="length" :value="length">{{ length }} 步</option>
      </select>
    </div>
    <button
      id="current-scramble"
      type="button"
      class="scramble-text"
      title="點擊即可複製打亂公式"
      @click="copy(scramble, '打亂公式已複製！')"
    >
      {{ scramble }}
    </button>
    <button type="button" class="refresh-button" :disabled="active" @click="nextScramble">
      換一個打亂
    </button>
  </section>
  <div class="practice-controls">
    <label for="timer-session">練習場次</label>
    <select
      id="timer-session"
      :value="activeSession.id"
      :disabled="active || !ready"
      @change="selectSession(($event.target as HTMLSelectElement).value)"
    >
      <option v-for="session in data.sessions" :key="session.id" :value="session.id">
        {{ session.name }}
      </option>
    </select>
    <RouterLink to="/history">查看練習紀錄</RouterLink>
    <label
      ><input v-model="inspectionEnabled" type="checkbox" :disabled="active" /> 15 秒觀察模式</label
    >
  </div>
  <section
    class="timer-container"
    :class="{ 'timer-running': running, 'timer-inspecting': inspecting }"
    aria-label="計時器"
  >
    <div class="timer-display" id="main-timer" :aria-label="inspecting ? '觀察倒數' : '經過時間'">
      {{ display
      }}<span v-if="state === 'stopped' && penalty === 'plus2'" class="timer-penalty-mark">
        (+2)</span
      >
    </div>
    <p v-if="inspecting" class="inspection-message" aria-live="polite">{{ inspectionMessage }}</p>
    <p v-else-if="running && penalty !== 'none'" class="inspection-message">
      本次判定：{{ penalty === 'dnf' ? 'DNF' : '+2' }}
    </p>
    <p v-else-if="state === 'stopped' && penalty !== 'none'" class="inspection-message">
      原始時間：{{ formatTime(elapsed) }}
    </p>
    <div class="timer-actions">
      <button ref="timerButton" class="timer-button" type="button" @click="toggleTimer">
        {{
          running
            ? '停止'
            : inspecting
              ? '開始還原 (Space)'
              : inspectionEnabled
                ? '開始觀察 (Space)'
                : state === 'stopped'
                  ? '重新開始'
                  : '開始計時 (Space)'
        }}
      </button>
      <button v-if="active" type="button" class="small-button" @click="cancelAttempt">
        取消本次練習
      </button>
    </div>
  </section>
</template>
