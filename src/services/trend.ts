import type { Solve } from '../types/practice'
import { effectiveTime } from './statistics'

export interface TrendPoint {
  attempt: number
  milliseconds: number | null
}

/** 標示原場次次數；DNF 保留位置並中斷折線，不當成零秒。 */
export function recentTrend(solves: readonly Solve[], limit = 24): TrendPoint[] {
  const sorted = [...solves].sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id))
  const recent = sorted.slice(-limit)
  return recent.map((solve, index) => {
    const time = effectiveTime(solve)
    return {
      attempt: sorted.length - recent.length + index + 1,
      milliseconds: time === 'DNF' ? null : time,
    }
  })
}
