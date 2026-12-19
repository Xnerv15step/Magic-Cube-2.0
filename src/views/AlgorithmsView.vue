<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { algorithms } from '../data/algorithms'
import type { CaseCategory } from '../types/cube'
import { usePractice } from '../composables/usePractice'
import { favoriteKey } from '../types/practice'
import {
  filterAlgorithms,
  filterByLength,
  type LengthFilter,
  type AlgorithmOrder,
} from '../services/search'
import FormulaCard from '../components/FormulaCard.vue'

const props = defineProps<{ category: CaseCategory }>()
const query = ref('')
const favoritesOnly = ref(false)
const length = ref<LengthFilter>('all')
const order = ref<AlgorithmOrder>('default')
function resetFilters() {
  query.value = ''
  favoritesOnly.value = false
  length.value = 'all'
  order.value = 'default'
}
const { favoriteKeys, learningByKey, ready } = usePractice()
const categories = [
  { category: 'F2L', label: '前兩層', to: '/f2l' },
  { category: 'OLL', label: '頂層定向', to: '/oll' },
  { category: 'PLL', label: '頂層排列', to: '/pll' },
] as const
const categoryOverview = computed(() =>
  categories.map((entry) => ({
    ...entry,
    total: algorithms[entry.category].length,
    reviewed: algorithms[entry.category].filter((item) =>
      learningByKey.value.has(favoriteKey(entry.category, item.id)),
    ).length,
  })),
)
watch(
  () => props.category,
  () => {
    resetFilters()
  },
)
const filtered = computed(() =>
  filterByLength(
    filterAlgorithms(algorithms[props.category], query.value, props.category).filter(
      (item) =>
        !favoritesOnly.value || favoriteKeys.value.has(favoriteKey(props.category, item.id)),
    ),
    length.value,
    order.value,
  ),
)
</script>

<template>
  <header class="page-heading">
    <div>
      <h1>公式庫</h1>
      <p>
        F2L、OLL、PLL · 共
        {{ categoryOverview.reduce((total, entry) => total + entry.total, 0) }} 組案例
      </p>
    </div>
    <RouterLink class="small-button" to="/guide">查看 CFOP 教學</RouterLink>
  </header>
  <nav class="category-navigation" aria-label="公式分類">
    <RouterLink
      v-for="entry in categoryOverview"
      :key="entry.category"
      :to="entry.to"
      class="category-module"
      :class="[
        'category-' + entry.category.toLowerCase(),
        { selected: category === entry.category },
      ]"
      :aria-label="entry.category + ' 公式庫'"
      :aria-current="category === entry.category ? 'page' : undefined"
    >
      <span class="category-block">{{ entry.category }}</span>
      <span class="category-detail">
        <span class="category-heading"
          ><strong>{{ entry.label }}</strong
          ><small>{{ entry.total }} 組</small></span
        >
        <span class="category-progress">{{
          ready ? '已練習 ' + entry.reviewed + ' / ' + entry.total : '讀取學習進度…'
        }}</span>
        <span class="category-track" aria-hidden="true"
          ><span :style="{ width: (ready ? (entry.reviewed / entry.total) * 100 : 0) + '%' }"></span
        ></span>
      </span>
    </RouterLink>
  </nav>
  <section
    class="formula-section"
    :class="'category-' + category.toLowerCase()"
    aria-labelledby="formula-heading"
  >
    <div class="section-heading formula-title">
      <h2 id="formula-heading">{{ category }} 公式庫</h2>
      <p class="result-count" aria-live="polite">
        {{ filtered.length }} / {{ algorithms[category].length }} 組公式
      </p>
    </div>
    <div class="formula-toolbar">
      <div class="search-container">
        <input
          v-model="query"
          type="search"
          id="formula-search"
          aria-label="搜尋公式內容或編號"
          placeholder="搜尋案例或記號，例如 F01、R U"
        />
      </div>
      <div class="practice-controls formula-filters">
        <label class="favorite-filter"
          ><input v-model="favoritesOnly" type="checkbox" :disabled="!ready" /> 只顯示收藏</label
        >
        <div class="field-inline">
          <label for="formula-length">記號數</label>
          <select id="formula-length" v-model="length">
            <option value="all">全部</option>
            <option value="short">8 個以下</option>
            <option value="medium">9–12 個</option>
            <option value="long">13 個以上</option>
          </select>
        </div>
        <div class="field-inline">
          <label for="formula-order">排序</label>
          <select id="formula-order" v-model="order">
            <option value="default">原始順序</option>
            <option value="shortest">記號數少至多</option>
            <option value="longest">記號數多至少</option>
          </select>
        </div>
        <button type="button" class="small-button" @click="resetFilters">清除篩選</button>
      </div>
    </div>
    <div class="formula-grid">
      <FormulaCard
        v-for="item in filtered"
        :key="category + '-' + item.id"
        :item="item"
        :category="category"
      />
    </div>
    <p v-if="filtered.length === 0" class="empty-state">找不到符合條件的公式。</p>
  </section>
</template>
