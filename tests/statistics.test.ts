import { describe, expect, it } from 'vitest'
import { practiceStatistics, rollingAverage } from '../src/services/statistics'
import type { Solve } from '../src/types/practice'

describe('場次統計', () => {
  it('資料不足時不計算平均', () => {
    expect(rollingAverage([10, 20, 30, 40], 5)).toBeNull()
    expect(practiceStatistics([])).toEqual({ count: 0, best: null, ao5: null, ao12: null })
  })
  it('取最近五筆，去掉一個最快及一個最慢', () => {
    expect(rollingAverage([10, 20, 30, 40, 100, 1], 5)).toBe(30)
    expect(rollingAverage([10, 10, 20, 30, 30], 5)).toBe(20)
  })
  it('Ao12 並不修改原始陣列', () => {
    const durations = [120, 110, 100, 90, 80, 70, 60, 50, 40, 30, 20, 10]
    expect(rollingAverage(durations, 12)).toBe(65)
    expect(durations[0]).toBe(120)
  })
  it('PB 與最新五筆按照時間計算', () => {
    const solves: Solve[] = [10, 50, 20, 30, 40, 60].map((durationMs, createdAt) => ({
      id: String(createdAt),
      sessionId: 'default',
      scramble: 'R',
      durationMs,
      createdAt,
    }))
    expect(practiceStatistics(solves)).toEqual({ count: 6, best: 10, ao5: 40, ao12: null })
  })
})
