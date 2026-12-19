import { describe, expect, it } from 'vitest'
import { recentTrend } from '../src/services/trend'
import { formatStatistic } from '../src/services/statistics'
import type { Solve } from '../src/types/practice'

const solve = (id: number, penalty: Solve['penalty'] = 'none'): Solve => ({
  id: String(id),
  sessionId: 'default',
  createdAt: id,
  durationMs: 12345,
  penalty,
  scramble: 'R U',
  inspectionMs: null,
})

describe('成績趨勢', () => {
  it('依日期排序，+2 納入、DNF 保留空缺、不改寫原紀錄', () => {
    const input = [solve(3, 'dnf'), solve(1), solve(2, 'plus2')]
    expect(recentTrend(input)).toEqual([
      { attempt: 1, milliseconds: 12340 },
      { attempt: 2, milliseconds: 14340 },
      { attempt: 3, milliseconds: null },
    ])
    expect(input[0]?.id).toBe('3')
    expect(input[1]?.durationMs).toBe(12345)
  })
  it('限制顯示近期 24 筆且次數仍為場次原始順序', () => {
    const result = recentTrend(Array.from({ length: 30 }, (_, index) => solve(index + 1)))
    expect(result).toHaveLength(24)
    expect(result[0]?.attempt).toBe(7)
    expect(result.at(-1)?.attempt).toBe(30)
    expect(recentTrend([])).toEqual([])
  })
  it('統計共用百分秒格式，保留 DNF 和未有紀錄', () => {
    expect(formatStatistic(12345)).toBe('00:12.35')
    expect(formatStatistic(null)).toBe('—')
    expect(formatStatistic('DNF')).toBe('DNF')
  })
})
