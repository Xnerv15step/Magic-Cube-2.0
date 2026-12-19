<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import CaseImage from './CaseImage.vue'
import { ratingLabels } from '../services/learning'
import type { AlgorithmCase, CaseCategory } from '../types/cube'
import { usePractice } from '../composables/usePractice'
import { notationCount } from '../services/search'
import { favoriteKey } from '../types/practice'
import { useToast } from '../composables/useToast'

const props = defineProps<{ item: AlgorithmCase; category: CaseCategory }>()
const { copy } = useToast()
const { favoriteKeys, learningByKey, ready, busy, toggleFavorite } = usePractice()
const favorited = computed(() => favoriteKeys.value.has(favoriteKey(props.category, props.item.id)))
const progress = computed(() => learningByKey.value.get(favoriteKey(props.category, props.item.id)))
</script>

<template>
  <article class="formula-card">
    <CaseImage :path="item.image" :code="item.code" />
    <div class="card-info">
      <div class="case-heading">
        <div class="case-code">
          {{ item.code }}
          <small class="case-length">{{ notationCount(item.algorithm) }} 個記號</small>
        </div>
        <button
          class="favorite-button"
          type="button"
          :aria-label="(favorited ? '取消收藏 ' : '收藏 ') + item.code"
          :aria-pressed="favorited"
          :disabled="!ready || busy"
          @click="toggleFavorite(category, item.id)"
        >
          {{ favorited ? '★' : '☆' }}
        </button>
      </div>
      <button
        class="case-algorithm"
        type="button"
        :aria-label="'複製 ' + item.code + ' 公式：' + item.algorithm"
        @click="copy(item.algorithm, '已複製公式：' + item.algorithm)"
      >
        {{ item.algorithm }}
      </button>
      <div class="case-training">
        <span class="case-progress">{{
          !ready ? '—' : progress ? ratingLabels[progress.lastRating] : '未練習'
        }}</span>
        <RouterLink
          :to="{ path: '/training', query: { category, case: String(item.id) } }"
          :aria-label="'練習 ' + item.code"
          >練習</RouterLink
        >
      </div>
    </div>
  </article>
</template>
