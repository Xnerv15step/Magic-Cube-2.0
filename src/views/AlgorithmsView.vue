<script setup lang="ts">
import { computed, ref, watch } from 'vue'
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
const { favoriteKeys, ready } = usePractice()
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
  <div class="search-container">
    <input
      v-model="query"
      type="search"
      id="formula-search"
      aria-label="搜尋公式內容或編號"
      placeholder="搜尋公式內容或編號 (例如: R U)..."
    />
  </div>
  <div class="practice-controls formula-filters">
    <label class="favorite-filter"
      ><input v-model="favoritesOnly" type="checkbox" :disabled="!ready" /> 只顯示收藏</label
    >
    <label for="formula-length">記號數</label>
    <select id="formula-length" v-model="length">
      <option value="all">全部</option>
      <option value="short">8 個以下</option>
      <option value="medium">9–12 個</option>
      <option value="long">13 個以上</option>
    </select>
    <label for="formula-order">排序</label>
    <select id="formula-order" v-model="order">
      <option value="default">原始順序</option>
      <option value="shortest">記號數少至多</option>
      <option value="longest">記號數多至少</option>
    </select>
    <button type="button" class="small-button" @click="resetFilters">清除篩選</button>
  </div>
  <h2 class="page-title">{{ category }} 公式庫</h2>
  <p class="result-count" aria-live="polite">
    {{ filtered.length }} / {{ algorithms[category].length }} 組公式
  </p>
  <div class="formula-grid">
    <FormulaCard
      v-for="item in filtered"
      :key="category + '-' + item.id"
      :item="item"
      :category="category"
    />
  </div>
  <p v-if="filtered.length === 0" class="empty-state">找不到符合條件的公式。</p>
</template>
