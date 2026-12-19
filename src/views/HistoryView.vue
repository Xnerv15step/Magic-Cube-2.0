<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { usePractice } from '../composables/usePractice'
import { useToast } from '../composables/useToast'
import type { Solve, SolvePenalty } from '../types/practice'
import { formatResult, formatTime } from '../services/timer'
import { formatStatistic, practiceStatistics } from '../services/statistics'
import SolveTrend from '../components/SolveTrend.vue'
import AppIcon from '../components/AppIcon.vue'
import { MAX_BACKUP_BYTES } from '../services/backup'

const practice = usePractice()
const { data, activeSession, ready, busy, pending } = practice
const { show, copy } = useToast()
const name = ref('')
const rename = ref('')
const visibleCount = ref(20)
const importing = ref(false)
const sortedSessions = computed(() =>
  [...data.value.sessions].sort((a, b) => a.createdAt - b.createdAt),
)
const solves = computed(() =>
  data.value.solves
    .filter((item) => item.sessionId === activeSession.value.id)
    .sort((a, b) => b.createdAt - a.createdAt || b.id.localeCompare(a.id)),
)
const stats = computed(() => practiceStatistics(solves.value))
const format = formatStatistic
async function changePenalty(solve: Solve, event: Event) {
  const select = event.target as HTMLSelectElement
  const penalty = select.value as SolvePenalty
  if (await practice.setSolvePenalty(solve.id, penalty)) show('成績判定已更新')
  else select.value = solve.penalty
}
const dateFormat = new Intl.DateTimeFormat('zh-TW', { dateStyle: 'short', timeStyle: 'short' })
watch(
  () => activeSession.value.id,
  () => {
    visibleCount.value = 20
    rename.value = ''
  },
)
async function addSession() {
  if (await practice.addSession(name.value)) {
    name.value = ''
    show('已新增練習場次')
  }
}
async function renameSession() {
  if (await practice.renameSession(activeSession.value.id, rename.value)) {
    rename.value = ''
    show('場次名稱已更新')
  }
}
async function remove(id: string) {
  if (window.confirm('確定刪除這筆紀錄？')) {
    if (await practice.removeSolve(id)) show('已刪除計時紀錄')
  }
}
async function download() {
  const backup = await practice.exportBackup()
  if (!backup) return
  const file = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(file)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = 'magic-cube-backup-' + new Date().toISOString().slice(0, 10) + '.json'
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  show('已匯出本地備份')
}
async function upload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  importing.value = true
  try {
    if (file.size > MAX_BACKUP_BYTES) throw new Error('備份檔過大（上限 20 MB）。')
    const counts = await practice.importBackup(await file.text())
    if (counts)
      show(
        `匯入完成：${counts.sessions} 場次、${counts.solves} 筆成績、${counts.favorites} 個收藏。` +
          (counts.learning ? ` 已新增 ${counts.learning} 筆學習進度。` : ''),
      )
  } catch (error) {
    show(error instanceof Error ? error.message : '匯入失敗')
  } finally {
    input.value = ''
    importing.value = false
  }
}
</script>
<template>
  <header class="page-heading">
    <div>
      <h1>練習紀錄</h1>
      <p>本地場次、成績統計與資料備份</p>
    </div>
    <RouterLink class="small-button" to="/">前往計時器</RouterLink>
  </header>
  <section class="practice-section" aria-labelledby="session-heading">
    <h2 id="session-heading">練習場次</h2>
    <div class="practice-controls">
      <label for="history-session">目前場次</label>
      <select
        id="history-session"
        :value="activeSession.id"
        :disabled="!ready || busy"
        @change="practice.selectSession(($event.target as HTMLSelectElement).value)"
      >
        <option v-for="session in sortedSessions" :key="session.id" :value="session.id">
          {{ session.name }}
        </option>
      </select>
    </div>
  </section>
  <section class="practice-section" aria-labelledby="stats-heading">
    <h2 id="stats-heading">本場次統計</h2>
    <dl class="practice-stats">
      <div>
        <dt>紀錄數</dt>
        <dd>{{ stats.count }}</dd>
        <small>DNF {{ stats.dnfCount }}</small>
      </div>
      <div>
        <dt>最佳成績 (PB)</dt>
        <dd>{{ format(stats.best) }}</dd>
      </div>
      <div>
        <dt>近期 Ao5</dt>
        <dd>{{ format(stats.ao5) }}</dd>
      </div>
      <div>
        <dt>近期 Ao12</dt>
        <dd>{{ format(stats.ao12) }}</dd>
      </div>
      <div>
        <dt>有效成績平均</dt>
        <dd>{{ format(stats.mean) }}</dd>
      </div>
      <div>
        <dt>有效成績數</dt>
        <dd>{{ stats.validCount }}</dd>
      </div>
      <div>
        <dt>最佳 Ao5</dt>
        <dd>{{ format(stats.bestAo5) }}</dd>
      </div>
      <div>
        <dt>最佳 Ao12</dt>
        <dd>{{ format(stats.bestAo12) }}</dd>
      </div>
    </dl>
    <p class="local-note">
      Ao5 / Ao12：最近 5 / 12 筆成績去掉一個最好與最差結果，兩筆以上 DNF 則平均為 DNF。+2
      納入成績，PB 與有效平均排除 DNF。
    </p>
  </section>
  <SolveTrend :solves="solves" :ready="ready" />
  <section class="practice-section" aria-labelledby="records-heading">
    <h2 id="records-heading">歷史成績</h2>
    <p v-if="!ready" class="empty-state">等待本地資料庫。</p>
    <p v-else-if="!solves.length" class="empty-state">目前場次尚無計時紀錄。</p>
    <div v-else class="history-list">
      <article v-for="solve in solves.slice(0, visibleCount)" :key="solve.id" class="history-row">
        <div class="history-time">
          <strong>{{ formatResult(solve.durationMs, solve.penalty) }}</strong>
          <small v-if="solve.penalty !== 'none'">原始 {{ formatTime(solve.durationMs) }}</small>
          <small v-if="solve.inspectionMs !== null"
            >觀察 {{ (solve.inspectionMs / 1000).toFixed(2) }} 秒</small
          >
          <time :datetime="new Date(solve.createdAt).toISOString()">{{
            dateFormat.format(solve.createdAt)
          }}</time>
        </div>
        <button
          type="button"
          class="history-scramble"
          title="複製打亂公式"
          @click="copy(solve.scramble, '打亂公式已複製！')"
        >
          <span class="algorithm-text">{{ solve.scramble }}</span>
          <AppIcon class="copy-icon" name="copy" :size="16" />
        </button>
        <div class="history-penalty">
          <label :for="'penalty-' + solve.id">手動判定</label>
          <select
            :id="'penalty-' + solve.id"
            :value="solve.penalty"
            :disabled="busy"
            @change="changePenalty(solve, $event)"
          >
            <option value="none">正常</option>
            <option value="plus2">+2</option>
            <option value="dnf">DNF</option>
          </select>
        </div>
        <button
          class="small-button danger-button"
          type="button"
          :disabled="busy"
          :aria-label="'刪除 ' + formatTime(solve.durationMs) + ' 紀錄'"
          @click="remove(solve.id)"
        >
          刪除
        </button>
      </article>
      <button
        v-if="visibleCount < solves.length"
        class="small-button"
        type="button"
        @click="visibleCount += 20"
      >
        載入更多（{{ Math.min(visibleCount, solves.length) }} / {{ solves.length }}）
      </button>
    </div>
  </section>
  <div class="history-management">
    <section class="practice-section" aria-labelledby="session-management-heading">
      <h2 id="session-management-heading">場次管理</h2>
      <div class="session-forms">
        <form class="practice-controls" @submit.prevent="addSession">
          <label for="new-session">新增場次</label>
          <input
            id="new-session"
            v-model="name"
            maxlength="60"
            placeholder="例如：每日練習"
            required
            :disabled="!ready || busy"
          />
          <button class="small-button" type="submit" :disabled="!ready || busy || !name.trim()">
            新增
          </button>
        </form>
        <form class="practice-controls" @submit.prevent="renameSession">
          <label for="rename-session">重新命名</label>
          <input
            id="rename-session"
            v-model="rename"
            maxlength="60"
            :placeholder="activeSession.name"
            required
            :disabled="!ready || busy"
          />
          <button class="small-button" type="submit" :disabled="!ready || busy || !rename.trim()">
            儲存名稱
          </button>
        </form>
      </div>
    </section>
    <section class="practice-section" aria-labelledby="backup-heading">
      <h2 id="backup-heading">資料備份</h2>
      <p class="local-note">
        成績、收藏及學習進度只儲存在目前瀏覽器，請定期備份。JSON
        包含所有場次、成績、收藏與學習進度。匯入以合併方式還原，保留本機相同 ID
        的資料；不包含本地偏好設定。
      </p>
      <div class="practice-controls">
        <button
          type="button"
          class="small-button"
          :disabled="!ready || busy || pending.length > 0"
          @click="download"
        >
          匯出 JSON
        </button>
        <label for="backup-file">匯入 JSON</label>
        <input
          id="backup-file"
          type="file"
          accept=".json,application/json"
          :disabled="!ready || busy || importing"
          @change="upload"
        />
      </div>
    </section>
  </div>
</template>
