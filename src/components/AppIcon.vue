<script lang="ts">
/** 本地線性 SVG，保持同一線寬及視覺尺寸；語意由外層按鈕／連結提供。 */
type IconName =
  | 'timer'
  | 'library'
  | 'training'
  | 'history'
  | 'guide'
  | 'help'
  | 'sun'
  | 'moon'
  | 'star'
  | 'copy'
  | 'refresh'
  | 'focus'
  | 'exit-focus'
  | 'close'

const paths: Record<IconName, string> = {
  timer: 'M9 2h6M12 5v2M18.5 5.5l1.5-1.5M12 11v4l3-2M20 15a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
  library: 'M3 4h4v16H3zM9 4h4v16H9zM15 5l4-1 3 15-4 1zM3 8h4M9 8h4',
  training:
    'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM13.5 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z',
  history: 'M3 4v5h5M3.5 9A9 9 0 1 1 3 15M12 7v5l3.5 2',
  guide: 'M12 6c-3-2.5-6-3-9-2v15c3-1 6-.5 9 2 3-2.5 6-3 9-2V4c-3-1-6-.5-9 2Zm0 0v15',
  help: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9.7 9a2.4 2.4 0 1 1 4 1.8c-1.2.8-1.7 1.4-1.7 2.7M12 17h.01',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4',
  moon: 'M20.6 15.2A8.7 8.7 0 0 1 8.8 3.4a8.8 8.8 0 1 0 11.8 11.8Z',
  star: 'M12 2.8 14.8 8.6l6.4.9-4.6 4.5 1.1 6.3L12 17.4l-5.7 2.9 1.1-6.3-4.6-4.5 6.4-.9Z',
  copy: 'M8 7h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM3 16V5a2 2 0 0 1 2-2h11',
  refresh: 'M20.5 4.5v5h-5M20 9a8 8 0 0 0-13.5-3M3.5 19.5v-5h5M4 15a8 8 0 0 0 13.5 3',
  focus: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  'exit-focus': 'M4 9h5V4m6 0v5h5M9 20v-5H4m11 5v-5h5',
  close: 'M6 6l12 12M18 6 6 18',
}
</script>

<script setup lang="ts">
const props = withDefaults(defineProps<{ name: IconName; size?: number; filled?: boolean }>(), {
  size: 18,
  filled: false,
})
</script>

<template>
  <svg
    class="app-icon"
    xmlns="http://www.w3.org/2000/svg"
    :width="props.size"
    :height="props.size"
    viewBox="0 0 24 24"
    :fill="props.filled ? 'currentColor' : 'none'"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path :d="paths[props.name]" />
  </svg>
</template>
