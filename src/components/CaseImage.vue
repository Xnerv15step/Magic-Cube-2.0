<script setup lang="ts">
import { ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{ path: string; code: string; size?: number; eager?: boolean }>(),
  { size: 65, eager: false },
)
const imageFailed = ref(false)
watch(
  () => props.path,
  () => {
    imageFailed.value = false
  },
)
const imageUrl = (path: string) => import.meta.env.BASE_URL + path.replace(/^\.\//, '')
</script>

<template>
  <div class="case-image">
    <img
      v-if="!imageFailed"
      :src="imageUrl(path)"
      :alt="code + ' 情境圖'"
      :width="size"
      :height="size"
      :loading="eager ? 'eager' : 'lazy'"
      decoding="async"
      @error="imageFailed = true"
    />
    <span v-else class="image-fallback" role="img" :aria-label="code + ' 情境圖無法載入'"
      >無圖片</span
    >
  </div>
</template>
