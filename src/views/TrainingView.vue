<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import CaseImage from '../components/CaseImage.vue'
import AppIcon from '../components/AppIcon.vue'
import { algorithms } from '../data/algorithms'
import type { CaseCategory } from '../types/cube'
import { favoriteKey, type LearningProgress, type ReviewRating } from '../types/practice'
import { usePractice } from '../composables/usePractice'
import { useToast } from '../composables/useToast'
import {
  filterTrainingCases,
  learningStatistics,
  pickTrainingCase,
  ratingLabels,
  type TrainingCase,
  type TrainingPool,
} from '../services/learning'

const route = useRoute()
const practice = usePractice()
const { learningByKey, favoriteKeys, ready, busy } = practice
const { show, copy } = useToast()
const categories = ['F2L', 'OLL', 'PLL'] as const
const catalog: TrainingCase[] = categories.flatMap((category) =>
  algorithms[category].map((item) => ({ key: favoriteKey(category, item.id), category, item })),
)
const category = ref<CaseCategory | 'all'>('all')
const pool = ref<TrainingPool>('all')
const selectedKey = ref('')
const current = shallowRef<TrainingCase | null>(null)
const revealed = ref(false)
const saved = shallowRef<LearningProgress | null>(null)
const saving = ref(false)
const now = ref(Date.now())
let previousKey: string | undefined
let interval: ReturnType<typeof setInterval> | undefined
const categoryCases = computed(() =>
  catalog.filter((entry) => category.value === 'all' || entry.category === category.value),
)
const available = computed(() =>
  filterTrainingCases(
    categoryCases.value,
    pool.value,
    favoriteKeys.value,
    learningByKey.value,
    now.value,
  ),
)
const stats = computed(() =>
  learningStatistics(categoryCases.value, learningByKey.value, now.value),
)
const currentProgress = computed(() =>
  current.value ? learningByKey.value.get(current.value.key) : undefined,
)
const nextReview = new Intl.DateTimeFormat('zh-TW', { dateStyle: 'medium', timeStyle: 'short' })

function updateNow() {
  now.value = Date.now()
}
onMounted(() => {
  interval = setInterval(updateNow, 15_000)
  window.addEventListener('focus', updateNow)
})
onUnmounted(() => {
  clearInterval(interval)
  window.removeEventListener('focus', updateNow)
})
function clearCurrent() {
  current.value = null
  revealed.value = false
  saved.value = null
}
function resetSelection() {
  selectedKey.value = ''
  clearCurrent()
}
watch(available, (items) => {
  // 已完成的待複習案例會移出池，但保留目前題目與成功提示。
  if (selectedKey.value && !items.some((entry) => entry.key === selectedKey.value))
    selectedKey.value = ''
})
function nextQuestion() {
  if (saving.value) return
  updateNow()
  const selection = available.value.some((entry) => entry.key === selectedKey.value)
    ? selectedKey.value
    : ''
  const next = pickTrainingCase(available.value, selection, previousKey)
  clearCurrent()
  if (next) {
    current.value = next
    previousKey = next.key
  }
}
function openCaseFromRoute() {
  if (route.path !== '/training') return
  const requestedCategory = route.query.category
  const requestedCase = route.query.case
  if (typeof requestedCategory !== 'string' || typeof requestedCase !== 'string') return
  const entry = catalog.find(
    (item) => item.category === requestedCategory && String(item.item.id) === requestedCase,
  )
  if (!entry) return
  category.value = entry.category
  pool.value = 'all'
  selectedKey.value = entry.key
  nextQuestion()
}
watch(() => route.fullPath, openCaseFromRoute, { immediate: true })
async function rate(rating: ReviewRating) {
  const entry = current.value
  if (!entry || !revealed.value || saved.value || saving.value || !ready.value) return
  saving.value = true
  try {
    const progress = await practice.rateCase(entry.category, entry.item.id, rating)
    if (progress) {
      saved.value = progress
      updateNow()
      show('已儲存學習進度')
    } else show('自評尚未儲存，請重試。')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <header class="page-heading">
    <div>
      <h1>公式訓練</h1>
      <p>回想原公式，再揭示答案並自評熟練度。</p>
    </div>
  </header>
  <div class="training-layout">
    <div class="training-workspace">
      <section class="practice-section" aria-labelledby="training-settings-heading">
        <h2 id="training-settings-heading">練習設定</h2>
        <div class="training-controls">
          <div class="field-stack">
            <label for="training-category">公式分類</label>
            <select
              id="training-category"
              v-model="category"
              :disabled="saving"
              @change="resetSelection"
            >
              <option value="all">全部分類</option>
              <option v-for="entry in categories" :key="entry" :value="entry">{{ entry }}</option>
            </select>
          </div>
          <div class="field-stack">
            <label for="training-pool">練習範圍</label>
            <select id="training-pool" v-model="pool" :disabled="saving" @change="resetSelection">
              <option value="all">全部案例</option>
              <option value="favorites" :disabled="!ready">我的收藏</option>
              <option value="due" :disabled="!ready">待複習</option>
              <option value="new" :disabled="!ready">未練習</option>
            </select>
          </div>
          <div class="field-stack">
            <label for="training-case">選擇案例</label>
            <select
              id="training-case"
              v-model="selectedKey"
              :disabled="saving || !available.length"
              @change="clearCurrent"
            >
              <option value="">隨機抽題</option>
              <option v-for="entry in available" :key="entry.key" :value="entry.key">
                {{ entry.category }} {{ entry.item.code }}
              </option>
            </select>
          </div>
        </div>
        <p class="local-note">符合範圍：{{ available.length }} 組案例。</p>
        <button
          v-if="!current"
          class="small-button primary-button"
          type="button"
          :disabled="saving || !available.length"
          @click="nextQuestion"
        >
          開始練習
        </button>
        <p v-if="!available.length" class="empty-state">
          目前沒有符合範圍的案例，請調整練習範圍或等候複習時間。
        </p>
      </section>
      <section
        v-if="current"
        class="practice-section training-question"
        :class="'category-' + current.category.toLowerCase()"
        aria-labelledby="training-case-title"
      >
        <h3 id="training-case-title">{{ current.category }} {{ current.item.code }}</h3>
        <CaseImage
          class="training-image"
          :path="current.item.image"
          :code="current.item.code"
          :size="240"
          eager
        />
        <p v-if="!ready" class="local-note">本地學習資料尚未載入。</p>
        <p v-else-if="currentProgress" class="local-note">
          累計自評 {{ currentProgress.reviewCount }} 次 ·
          {{ ratingLabels[currentProgress.lastRating] }}
        </p>
        <p v-else class="local-note">尚無此案例的學習紀錄</p>
        <p v-if="currentProgress && !saved" class="local-note">
          下次複習：{{ nextReview.format(currentProgress.dueAt) }}
        </p>
        <div v-if="!revealed" class="practice-controls">
          <button type="button" class="refresh-button" @click="revealed = true">揭示公式</button>
        </div>
        <div v-else class="training-answer">
          <button
            class="case-algorithm"
            type="button"
            aria-label="複製訓練公式"
            @click="copy(current.item.algorithm, '已複製公式')"
          >
            <span class="algorithm-text">{{ current.item.algorithm }}</span>
            <AppIcon class="copy-icon" name="copy" :size="16" />
          </button>
          <h4>這次練習的熟悉程度</h4>
          <div class="practice-controls training-ratings">
            <button
              class="small-button rating-button rating-again"
              type="button"
              :disabled="!ready || busy || saving || !!saved"
              @click="rate('again')"
            >
              不熟悉
            </button>
            <button
              class="small-button rating-button rating-hard"
              type="button"
              :disabled="!ready || busy || saving || !!saved"
              @click="rate('hard')"
            >
              有點熟悉
            </button>
            <button
              class="small-button rating-button rating-good"
              type="button"
              :disabled="!ready || busy || saving || !!saved"
              @click="rate('good')"
            >
              熟練
            </button>
          </div>
          <p v-if="saved" class="training-saved" aria-live="polite">
            已儲存：{{ ratingLabels[saved.lastRating] }}。下次複習：{{
              nextReview.format(saved.dueAt)
            }}
          </p>
          <p v-else class="local-note">依照這次練習的實際情況選擇熟練度。</p>
        </div>
        <div class="practice-controls">
          <button
            class="small-button"
            type="button"
            :disabled="saving || !available.length"
            @click="nextQuestion"
          >
            {{ selectedKey ? '再練此題' : '下一題' }}
          </button>
        </div>
      </section>
    </div>
    <aside class="training-sidebar">
      <section class="practice-section" aria-labelledby="training-progress-heading">
        <h2 id="training-progress-heading">學習進度</h2>
        <p v-if="!ready" class="local-note">本地學習資料尚未載入，仍可瀏覽題目。</p>
        <dl v-else class="practice-stats learning-stats">
          <div>
            <dt>已練習</dt>
            <dd data-testid="learning-reviewed">{{ stats.reviewed }} / {{ stats.total }}</dd>
          </div>
          <div>
            <dt>自評熟練</dt>
            <dd data-testid="learning-familiar">{{ stats.familiar }}</dd>
          </div>
          <div>
            <dt>待複習</dt>
            <dd data-testid="learning-due">{{ stats.due }}</dd>
          </div>
          <div>
            <dt>未練習</dt>
            <dd>{{ stats.total - stats.reviewed }}</dd>
          </div>
        </dl>
        <div v-if="ready" class="learning-progress">
          <div class="section-heading">
            <span>已練習比例</span
            ><strong
              >{{ stats.total ? Math.round((stats.reviewed / stats.total) * 100) : 0 }}%</strong
            >
          </div>
          <progress
            :value="stats.reviewed"
            :max="stats.total || 1"
            aria-label="已練習比例"
          ></progress>
        </div>
        <p class="local-note">待複習只計算已練習且期限已到的案例。</p>
      </section>

      <section class="practice-section">
        <h2>複習規則</h2>
        <dl class="review-rules">
          <div>
            <dt class="rating-again">不熟悉</dt>
            <dd>10 分鐘後</dd>
          </div>
          <div>
            <dt class="rating-hard">有點熟悉</dt>
            <dd>1 天後</dd>
          </div>
          <div>
            <dt class="rating-good">熟練</dt>
            <dd>1～90 天後</dd>
          </div>
        </dl>
        <p class="local-note">連續熟練會逐步拉長間隔，自評不驗證公式正確性。</p>
      </section>
    </aside>
  </div>
</template>
