<script setup lang="ts">
import { ref, watch } from 'vue'
import type { AlgorithmCase } from '../types/cube'
import { useToast } from '../composables/useToast'

const props = defineProps<{ item: AlgorithmCase }>()
const { copy } = useToast()
const imageFailed = ref(false)
watch(
  () => props.item.image,
  () => {
    imageFailed.value = false
  },
)
const imageUrl = (path: string) => import.meta.env.BASE_URL + path.replace(/^\.\//, '')
</script>

<template>
  <article class="formula-card">
    <div class="case-image">
      <img
        v-if="!imageFailed"
        :src="imageUrl(item.image)"
        :alt="item.code + ' 情境圖'"
        width="65"
        height="65"
        loading="lazy"
        decoding="async"
        @error="imageFailed = true"
      />
      <span v-else class="image-fallback" role="img" :aria-label="item.code + ' 情境圖無法載入'"
        >無圖片</span
      >
    </div>
    <div class="card-info">
      <div class="case-code">{{ item.code }}</div>
      <button
        class="case-algorithm"
        type="button"
        :aria-label="'複製 ' + item.code + ' 公式：' + item.algorithm"
        @click="copy(item.algorithm, '已複製公式：' + item.algorithm)"
      >
        {{ item.algorithm }}
      </button>
    </div>
  </article>
</template>
