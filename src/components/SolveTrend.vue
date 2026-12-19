<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Solve } from '../types/practice'
import { recentTrend } from '../services/trend'
import { formatTime } from '../services/timer'

const props = defineProps<{ solves: readonly Solve[]; ready: boolean }>()
const points = computed(() => recentTrend(props.solves))
const valid = computed(() => points.value.filter((point) => point.milliseconds !== null))
const canvas = ref<HTMLCanvasElement | null>(null)

function draw() {
  const element = canvas.value
  if (!element || !valid.value.length) return
  const ctx = element.getContext('2d')
  if (!ctx) return
  const width = element.clientWidth
  const height = element.clientHeight
  if (width < 1 || height < 1) return
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
  element.width = Math.round(width * pixelRatio)
  element.height = Math.round(height * pixelRatio)
  ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  const style = getComputedStyle(element)
  const color = (name: string) => style.getPropertyValue(name).trim()
  const times = valid.value.map((point) => point.milliseconds!)
  const maximum = Math.max(...times) / 1000
  // 以整數秒刻度從零開始，避免相近資料被誇大；長時間還原自動調整範圍。
  const rough = Math.max(1, maximum / 3)
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step = Math.ceil(rough / magnitude) * magnitude
  const ceiling = Math.max(step * 3, Math.ceil(maximum / step) * step)
  const top = 13
  const bottom = height - 25
  const left = maximum >= 1000 ? 64 : 45
  const right = width - 16
  const y = (ms: number) => bottom - (ms / 1000 / ceiling) * (bottom - top)
  const x = (index: number) =>
    points.value.length === 1
      ? (left + right) / 2
      : left + ((right - left) * index) / (points.value.length - 1)
  ctx.font = '11px system-ui, sans-serif'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'middle'
  for (let tick = 0; tick <= 3; tick++) {
    const value = (ceiling / 3) * tick
    const position = y(value * 1000)
    ctx.strokeStyle = color('--chart-grid')
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(left, position)
    ctx.lineTo(right, position)
    ctx.stroke()
    ctx.fillStyle = color('--text-secondary')
    ctx.fillText(Number(value.toFixed(1)) + 's', left - 7, position)
  }
  ctx.strokeStyle = color('--chart-line')
  ctx.lineWidth = 2
  ctx.lineJoin = 'round'
  ctx.beginPath()
  let connected = false
  points.value.forEach((point, index) => {
    if (point.milliseconds === null) {
      connected = false
      return
    }
    if (connected) ctx.lineTo(x(index), y(point.milliseconds))
    else ctx.moveTo(x(index), y(point.milliseconds))
    connected = true
  })
  ctx.stroke()
  ctx.fillStyle = color('--chart-line')
  points.value.forEach((point, index) => {
    if (point.milliseconds === null) return
    ctx.beginPath()
    ctx.arc(
      x(index),
      y(point.milliseconds),
      index === points.value.length - 1 ? 4 : 2.5,
      0,
      Math.PI * 2,
    )
    ctx.fill()
  })
  ctx.fillStyle = color('--text-secondary')
  ctx.textBaseline = 'bottom'
  ctx.textAlign = 'left'
  ctx.fillText('第 ' + points.value[0]!.attempt + ' 次', left, height - 3)
  if (points.value.length > 1) {
    ctx.textAlign = 'right'
    ctx.fillText('第 ' + points.value.at(-1)!.attempt + ' 次', right, height - 3)
  }
}
// 只在資料、尺寸或主題變動時重畫，不跟隨計時器逐幀更新。
watch(
  canvas,
  (element, _, onCleanup) => {
    if (!element) return
    const resize = new ResizeObserver(draw)
    resize.observe(element)
    const theme = new MutationObserver(draw)
    theme.observe(document.body, { attributes: true, attributeFilter: ['class'] })
    draw()
    onCleanup(() => {
      resize.disconnect()
      theme.disconnect()
    })
  },
  { flush: 'post' },
)
watch(points, draw, { flush: 'post' })
</script>

<template>
  <section class="practice-section trend-panel" aria-labelledby="trend-heading">
    <div class="section-heading">
      <h2 id="trend-heading">成績趨勢</h2>
      <span v-if="points.length" class="muted">最近 {{ points.length }} 次</span>
    </div>
    <p v-if="!ready" class="empty-state">等待本地資料庫。</p>
    <p v-else-if="!points.length" class="empty-state">完成一次還原後，即可查看時間趨勢。</p>
    <template v-else>
      <canvas
        v-if="valid.length"
        ref="canvas"
        class="trend-canvas"
        role="img"
        aria-label="有效還原時間折線圖，DNF 留白。下方可查看數值。"
      ></canvas>
      <p v-else class="empty-state">最近的成績均為 DNF，尚無有效時間可繪製。</p>
      <details class="trend-details">
        <summary>
          查看圖表資料<span v-if="valid.length < points.length">（DNF 不繪製）</span>
        </summary>
        <ol class="trend-data">
          <li v-for="point in points" :key="point.attempt">
            <span>第 {{ point.attempt }} 次</span>
            <strong>{{
              point.milliseconds === null ? 'DNF' : formatTime(point.milliseconds)
            }}</strong>
          </li>
        </ol>
      </details>
    </template>
  </section>
</template>
