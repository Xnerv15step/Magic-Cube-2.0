<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { algorithms } from '../data/algorithms'
import type { CaseCategory } from '../types/cube'
import { usePractice } from '../composables/usePractice'
import { favoriteKey } from '../types/practice'
import { filterAlgorithms } from '../services/search'
import FormulaCard from '../components/FormulaCard.vue'

const props = defineProps<{ category: CaseCategory }>()
const query = ref('')
const favoritesOnly = ref(false)
const { favoriteKeys, ready } = usePractice()
watch(
  () => props.category,
  () => {
    query.value = ''
    favoritesOnly.value = false
  },
)
const filtered = computed(() =>
  filterAlgorithms(algorithms[props.category], query.value, props.category).filter(
    (item) => !favoritesOnly.value || favoriteKeys.value.has(favoriteKey(props.category, item.id)),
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
  <label class="favorite-filter"
    ><input v-model="favoritesOnly" type="checkbox" :disabled="!ready" /> 只顯示收藏</label
  >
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
