import type { Solve } from '../types/practice'
import { formatTime } from './timer'

export type StatisticalResult = number | 'DNF' | null
type AttemptResult = number | 'DNF'

/** 原始毫秒不改寫；成績以百分秒截斷，再加入罰時。 */
export function effectiveTime(solve: Pick<Solve, 'durationMs' | 'penalty'>): AttemptResult {
  if (solve.penalty === 'dnf') return 'DNF'
  return Math.floor(solve.durationMs / 10) * 10 + (solve.penalty === 'plus2' ? 2000 : 0)
}

/** 取最近 N 筆，去掉一個最好及最差；一個 DNF 可作最差值，兩個以上則整組 DNF。 */
export function rollingAverage(
  durations: readonly AttemptResult[],
  size: 5 | 12,
): StatisticalResult {
  if (durations.length < size) return null
  const window = durations.slice(0, size)
  const dnf = window.filter((value) => value === 'DNF').length
  if (dnf > 1) return 'DNF'
  const valid = window
    .filter((value): value is number => typeof value === 'number')
    .sort((a, b) => a - b)
  const kept = valid.slice(1, dnf ? undefined : -1)
  return kept.reduce((sum, value) => sum + value, 0) / (size - 2)
}
function bestAverage(times: readonly AttemptResult[], size: 5 | 12): StatisticalResult {
  if (times.length < size) return null
  let best: number | 'DNF' = 'DNF'
  for (let index = 0; index <= times.length - size; index++) {
    const value = rollingAverage(times.slice(index, index + size), size)
    if (typeof value === 'number' && (best === 'DNF' || value < best)) best = value
  }
  return best
}

export function practiceStatistics(solves: readonly Solve[]) {
  const times = [...solves]
    .sort((a, b) => b.createdAt - a.createdAt || b.id.localeCompare(a.id))
    .map(effectiveTime)
  const valid = times.filter((value): value is number => typeof value === 'number')
  return {
    count: times.length,
    validCount: valid.length,
    dnfCount: times.length - valid.length,
    best: valid.length ? valid.reduce((best, time) => Math.min(best, time)) : null,
    mean: valid.length ? valid.reduce((sum, time) => sum + time, 0) / valid.length : null,
    ao5: rollingAverage(times, 5),
    ao12: rollingAverage(times, 12),
    bestAo5: bestAverage(times, 5),
    bestAo12: bestAverage(times, 12),
  }
}

/** 平均四捨五入至百分秒；有效單次成績來自 effectiveTime。 */
export function formatStatistic(value: StatisticalResult): string {
  return value === null ? '—' : value === 'DNF' ? value : formatTime(Math.round(value / 10) * 10)
}
