<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { useTimer } from '../composables/useTimer'
import { generateScramble } from '../services/scramble'
import { formatTime, formatResult, inspectionPenalty, INSPECTION_LIMIT_MS } from '../services/timer'
import { usePractice } from '../composables/usePractice'
import { useToast } from '../composables/useToast'
import { formatStatistic, practiceStatistics } from '../services/statistics'
import SolveTrend from '../components/SolveTrend.vue'
import AppIcon from '../components/AppIcon.vue'
import { readSetting, writeSetting } from '../utils/storage'

const { state, elapsed, penalty, beginInspection, start, stop, reset } = useTimer()
const { show, copy } = useToast()
const { data, activeSession, ready, selectSession, recordSolve } = usePractice()
const focusMode = ref(false)
const solves = computed(() =>
  data.value.solves
    .filter((solve) => solve.sessionId === activeSession.value.id)
    .sort((a, b) => b.createdAt - a.createdAt || b.id.localeCompare(a.id)),
)
const stats = computed(() => practiceStatistics(solves.value))
const recent = computed(() => solves.value.slice(0, 7))
const dateFormat = new Intl.DateTimeFormat('zh-TW', { hour: '2-digit', minute: '2-digit' })
const format = (value: Parameters<typeof formatStatistic>[0]) =>
  ready.value ? formatStatistic(value) : '—'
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
  return '按開始還原按鈕，結束觀察並開始計時。'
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
  if (document.querySelector('dialog[open]')) return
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
  <header class="page-heading">
    <div>
      <h1>計時器</h1>
      <p>3×3 魔術方塊 · {{ activeSession.name }}</p>
    </div>
    <div class="heading-actions">
      <div class="field-inline">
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
      </div>
      <button
        class="small-button"
        type="button"
        :aria-pressed="focusMode"
        @click="focusMode = !focusMode"
      >
        <AppIcon :name="focusMode ? 'exit-focus' : 'focus'" :size="16" />
        {{ focusMode ? '結束專注模式' : '專注模式' }}
      </button>
    </div>
  </header>
  <div class="timer-layout" :class="{ 'focus-mode': focusMode }">
    <div class="timer-workspace">
      <section class="timer-surface" aria-label="計時工作台">
        <section class="scramble-container" aria-labelledby="scramble-heading">
          <div class="section-heading">
            <h2 id="scramble-heading">{{ state === 'stopped' ? '下一次打亂' : '本次打亂' }}</h2>
            <div class="practice-controls">
              <label for="scramble-length">打亂步數</label>
              <select
                id="scramble-length"
                :value="scrambleLength"
                :disabled="active"
                @change="setLength"
              >
                <option v-for="length in lengths" :key="length" :value="length">
                  {{ length }} 步
                </option>
              </select>
              <button type="button" class="small-button" :disabled="active" @click="nextScramble">
                <AppIcon name="refresh" :size="16" /> 換一個打亂
              </button>
            </div>
          </div>
          <button
            id="current-scramble"
            type="button"
            class="scramble-text"
            title="點擊複製打亂公式"
            @click="copy(scramble, '打亂公式已複製！')"
          >
            {{ scramble }}
          </button>
          <button
            type="button"
            class="text-button scramble-copy"
            @click="copy(scramble, '打亂公式已複製！')"
          >
            <AppIcon name="copy" :size="16" /> 複製打亂
          </button>
        </section>
        <section
          class="timer-container"
          :class="{ 'timer-running': running, 'timer-inspecting': inspecting }"
          aria-label="計時器"
        >
          <div class="timer-state">
            <span class="state-indicator"></span
            >{{
              inspecting
                ? '觀察中'
                : running
                  ? '計時中'
                  : state === 'stopped'
                    ? '已完成'
                    : '準備練習'
            }}
          </div>
          <div
            id="main-timer"
            class="timer-display"
            :aria-label="inspecting ? '觀察倒數' : '經過時間'"
          >
            <span v-if="display.includes('.')"
              >{{ display.split('.')[0]
              }}<span class="timer-fraction">.{{ display.split('.')[1] }}</span></span
            ><span v-else>{{ display }}</span
            ><span v-if="state === 'stopped' && penalty === 'plus2'" class="timer-penalty-mark">
              (+2)</span
            >
          </div>
          <p v-if="inspecting" class="inspection-message" aria-live="polite">
            {{ inspectionMessage }}
          </p>
          <p v-else-if="running && penalty !== 'none'" class="inspection-message">
            本次判定：{{ penalty === 'dnf' ? 'DNF' : '+2' }}
          </p>
          <p v-else-if="state === 'stopped' && penalty !== 'none'" class="inspection-message">
            原始時間：{{ formatTime(elapsed) }}
          </p>
          <div class="timer-actions">
            <button ref="timerButton" class="timer-button" type="button" @click="toggleTimer">
              <span
                >{{
                  running
                    ? '停止'
                    : inspecting
                      ? '開始還原'
                      : inspectionEnabled
                        ? '開始觀察'
                        : state === 'stopped'
                          ? '重新開始'
                          : '開始計時'
                }}<span
                  v-if="!running && (inspecting || inspectionEnabled || state !== 'stopped')"
                  class="keyboard-shortcut"
                >
                  (Space)</span
                ></span
              >
            </button>
            <button v-if="active" type="button" class="small-button" @click="cancelAttempt">
              取消本次練習
            </button>
          </div>
          <p class="keyboard-hint">也可使用 <kbd>Space</kbd> 操作</p>
        </section>
        <div class="timer-footer">
          <label class="checkbox-label"
            ><input v-model="inspectionEnabled" type="checkbox" :disabled="active" /> 15
            秒觀察模式</label
          >
          <RouterLink to="/history">查看練習紀錄</RouterLink>
        </div>
      </section>
      <template v-if="!focusMode">
        <dl class="timer-metrics">
          <div class="metric metric-blue">
            <dt>個人最佳 PB</dt>
            <dd data-testid="home-pb">{{ format(stats.best) }}</dd>
          </div>
          <div class="metric metric-yellow">
            <dt>近期 Ao5</dt>
            <dd>{{ format(stats.ao5) }}</dd>
          </div>
          <div class="metric metric-red">
            <dt>近期 Ao12</dt>
            <dd>{{ format(stats.ao12) }}</dd>
          </div>
        </dl>
        <SolveTrend :solves="solves" :ready="ready" />
      </template>
    </div>
    <aside v-if="!focusMode" class="timer-sidebar">
      <section class="practice-section">
        <div class="section-heading"><h2>場次統計</h2></div>
        <p class="local-note">{{ activeSession.name }} · {{ ready ? stats.count : '—' }} 次還原</p>
        <dl class="session-overview">
          <div>
            <dt>有效成績平均</dt>
            <dd>{{ format(stats.mean) }}</dd>
          </div>
          <div>
            <dt>最佳 Ao5</dt>
            <dd>{{ format(stats.bestAo5) }}</dd>
          </div>
          <div>
            <dt>最佳 Ao12</dt>
            <dd>{{ format(stats.bestAo12) }}</dd>
          </div>
          <div>
            <dt>有效 / 總次數</dt>
            <dd>{{ ready ? stats.validCount + ' / ' + stats.count : '—' }}</dd>
          </div>
          <div>
            <dt>DNF</dt>
            <dd>{{ ready ? stats.dnfCount : '—' }}</dd>
          </div>
        </dl>
      </section>
      <section class="practice-section recent-panel">
        <div class="section-heading">
          <h2>近期紀錄</h2>
          <RouterLink to="/history">全部紀錄</RouterLink>
        </div>
        <p v-if="!ready" class="empty-state">等待本地資料庫。</p>
        <p v-else-if="!recent.length" class="empty-state">這個場次尚無成績。</p>
        <ol v-else class="recent-list">
          <li v-for="(solve, index) in recent" :key="solve.id" :class="{ latest: index === 0 }">
            <span class="attempt-number">{{ solves.length - index }}.</span>
            <strong>{{ formatResult(solve.durationMs, solve.penalty) }}</strong>
            <time :datetime="new Date(solve.createdAt).toISOString()">{{
              dateFormat.format(solve.createdAt)
            }}</time>
          </li>
        </ol>
      </section>
    </aside>
  </div>
</template>
