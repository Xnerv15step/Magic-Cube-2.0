import { describe, expect, it } from 'vitest'
import { effectiveTime, practiceStatistics, rollingAverage } from '../src/services/statistics'
import type { Solve } from '../src/types/practice'

describe('場次統計', () => {
  it('資料不足時不計算平均', () => {
    expect(rollingAverage([10, 20, 30, 40], 5)).toBeNull()
    expect(practiceStatistics([])).toEqual({
      count: 0,
      validCount: 0,
      dnfCount: 0,
      best: null,
      mean: null,
      ao5: null,
      ao12: null,
      bestAo5: null,
      bestAo12: null,
    })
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
  it('+2 以原始時間加兩秒，而 DNF 不視為有效時間', () => {
    expect(effectiveTime({ durationMs: 12347, penalty: 'plus2' })).toBe(14340)
    expect(effectiveTime({ durationMs: 12347, penalty: 'dnf' })).toBe('DNF')
  })
  it('一筆 DNF 可作為最差值，兩筆則平均 DNF', () => {
    expect(rollingAverage([100, 200, 300, 400, 'DNF'], 5)).toBe(300)
    expect(rollingAverage([100, 200, 300, 'DNF', 'DNF'], 5)).toBe('DNF')
    const twelve = [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000, 1100, 'DNF'] as const
    expect(rollingAverage(twelve, 12)).toBe(650)
    expect(rollingAverage([...twelve.slice(1), 'DNF'], 12)).toBe('DNF')
  })
  it('DNF 不納入 PB 及有效平均，+2 納入', () => {
    const base = { sessionId: 'default', scramble: 'R', inspectionMs: null }
    const solves: Solve[] = [
      { ...base, id: 'a', createdAt: 1, durationMs: 1000, penalty: 'dnf' },
      { ...base, id: 'b', createdAt: 2, durationMs: 10000, penalty: 'plus2' },
      { ...base, id: 'c', createdAt: 3, durationMs: 14000, penalty: 'none' },
    ]
    expect(practiceStatistics(solves)).toMatchObject({
      count: 3,
      validCount: 2,
      dnfCount: 1,
      best: 12000,
      mean: 13000,
    })
  })
  it('PB 與最新五筆按照時間計算', () => {
    const solves: Solve[] = [10, 50, 20, 30, 40, 60].map((durationMs, createdAt) => ({
      id: String(createdAt),
      sessionId: 'default',
      scramble: 'R',
      durationMs,
      penalty: 'none',
      inspectionMs: null,
      createdAt,
    }))
    expect(practiceStatistics(solves)).toEqual({
      count: 6,
      validCount: 6,
      dnfCount: 0,
      best: 10,
      mean: 35,
      ao5: 40,
      ao12: null,
      bestAo5: 30,
      bestAo12: null,
    })
  })
})
