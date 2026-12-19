import { onUnmounted, ref } from 'vue'
import { Timer } from '../services/timer'

export function useTimer() {
  const timer = new Timer()
  const state = ref(timer.state)
  const elapsed = ref(0)
  const penalty = ref(timer.penalty)
  let frame = 0
  function update() {
    elapsed.value = timer.elapsed
    if (timer.state === 'running' || timer.state === 'inspecting')
      frame = requestAnimationFrame(update)
  }
  function sync() {
    state.value = timer.state
    elapsed.value = timer.elapsed
    penalty.value = timer.penalty
    cancelAnimationFrame(frame)
    if (timer.state === 'running' || timer.state === 'inspecting')
      frame = requestAnimationFrame(update)
  }
  function beginInspection() {
    timer.beginInspection()
    sync()
  }
  function start() {
    timer.start()
    sync()
  }
  function stop() {
    const durationMs = timer.stop()
    sync()
    return { durationMs, penalty: timer.penalty, inspectionMs: timer.inspectionMs }
  }
  function reset() {
    timer.reset()
    sync()
  }
  onUnmounted(reset)
  return { state, elapsed, penalty, beginInspection, start, stop, reset }
}
