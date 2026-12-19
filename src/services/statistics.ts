import type { Solve } from '../types/practice'

/** 最新 N 筆有效成績去掉一個最快及最慢值，再取平均。Phase 2 尚無 +2/DNF。 */
export function rollingAverage(durations: readonly number[], size: 5 | 12): number | null {
  if (durations.length < size) return null
  const window = durations.slice(0, size).sort((a, b) => a - b)
  return window.slice(1, -1).reduce((sum, value) => sum + value, 0) / (size - 2)
}
export function practiceStatistics(solves: readonly Solve[]) {
  const times = [...solves]
    .sort((a, b) => b.createdAt - a.createdAt || b.id.localeCompare(a.id))
    .map((solve) => solve.durationMs)
  return {
    count: times.length,
    best: times.length ? times.reduce((best, time) => Math.min(best, time)) : null,
    ao5: rollingAverage(times, 5),
    ao12: rollingAverage(times, 12),
  }
}
