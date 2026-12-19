import { onUnmounted, ref } from 'vue'
import { Timer } from '../services/timer'

export function useTimer() {
  const timer = new Timer()
  const state = ref(timer.state)
  const elapsed = ref(0)
  let frame = 0
  function update() {
    elapsed.value = timer.elapsed
    if (timer.state === 'running') frame = requestAnimationFrame(update)
  }
  function start() {
    timer.start()
    state.value = timer.state
    elapsed.value = 0
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(update)
  }
  function stop() {
    const result = timer.stop()
    cancelAnimationFrame(frame)
    elapsed.value = result
    state.value = timer.state
    return result
  }
  onUnmounted(() => {
    cancelAnimationFrame(frame)
    timer.reset()
  })
  return { state, elapsed, start, stop }
}
