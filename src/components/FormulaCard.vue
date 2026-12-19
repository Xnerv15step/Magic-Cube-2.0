<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import CaseImage from './CaseImage.vue'
import AppIcon from './AppIcon.vue'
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
    <div class="case-heading">
      <h3 class="case-code">{{ item.code }}</h3>
      <button
        class="favorite-button"
        type="button"
        :aria-label="(favorited ? '取消收藏 ' : '收藏 ') + item.code"
        :aria-pressed="favorited"
        :disabled="!ready || busy"
        @click="toggleFavorite(category, item.id)"
      >
        <AppIcon name="star" :size="22" :filled="favorited" />
      </button>
    </div>
    <CaseImage :path="item.image" :code="item.code" :size="132" />
    <button
      class="case-algorithm"
      type="button"
      :aria-label="'複製 ' + item.code + ' 公式：' + item.algorithm"
      @click="copy(item.algorithm, '已複製公式：' + item.algorithm)"
    >
      <span class="algorithm-text">{{ item.algorithm }}</span><span
        class="copy-hint"
        aria-hidden="true"
        ><AppIcon name="copy" :size="14" /> 複製</span
      >
    </button>
    <div class="case-meta">
      <span class="case-length">{{ notationCount(item.algorithm) }} 個記號</span>
      <span class="case-progress" :class="progress ? 'rating-' + progress.lastRating : ''">{{
        !ready ? '—' : progress ? ratingLabels[progress.lastRating] : '未練習'
      }}</span>
    </div>
    <RouterLink
      class="case-train-link"
      :to="{ path: '/training', query: { category, case: String(item.id) } }"
      :aria-label="'練習 ' + item.code"
      >開始練習</RouterLink
    >
  </article>
</template>
