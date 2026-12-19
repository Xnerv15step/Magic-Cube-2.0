import { describe, expect, it } from 'vitest'
import {
  filterTrainingCases,
  isDue,
  learningStatistics,
  MINUTE_MS,
  pickTrainingCase,
  REVIEW_DAYS,
  scheduleReview,
  type TrainingCase,
} from '../src/services/learning'
import type { LearningProgress } from '../src/types/practice'

const day = 24 * 60 * MINUTE_MS
const now = 10000
const f2l: TrainingCase = {
  key: 'F2L:1',
  category: 'F2L',
  item: { id: 1, code: 'F01', image: 'x', algorithm: 'R U' },
}
const oll: TrainingCase = {
  key: 'OLL:1',
  category: 'OLL',
  item: { id: 1, code: 'O01', image: 'y', algorithm: 'U R' },
}

describe('自評與間隔複習', () => {
  it('連續熟練由一日至九十日並設上限', () => {
    let progress: LearningProgress | undefined
    for (const days of [...REVIEW_DAYS, 90]) {
      progress = scheduleReview('F2L', 1, progress, 'good', now)
      expect(progress.dueAt - now).toBe(days * day)
    }
    expect(progress?.reviewCount).toBe(8)
    expect(progress?.streak).toBe(7)
  })
  it('不熟悉安排十分鐘、有點熟悉安排一天，兩者中斷連續熟練', () => {
    const good = scheduleReview('F2L', 1, undefined, 'good', now)
    const again = scheduleReview('F2L', 1, good, 'again', now)
    const hard = scheduleReview('F2L', 1, good, 'hard', now)
    expect(again).toMatchObject({ reviewCount: 2, streak: 0, dueAt: now + 10 * MINUTE_MS })
    expect(hard).toMatchObject({ reviewCount: 2, streak: 0, dueAt: now + day })
    expect(isDue(again, again.dueAt - 1)).toBe(false)
    expect(isDue(again, again.dueAt)).toBe(true)
  })
  it('不同分類相同 id 不互相覆寫，時鐘倒轉不倒退', () => {
    const good = scheduleReview('F2L', 1, undefined, 'good', now)
    expect(scheduleReview('OLL', 1, good, 'good', now)).toMatchObject({
      key: 'OLL:1',
      reviewCount: 1,
    })
    expect(scheduleReview('F2L', 1, good, 'again', now - 1000).lastReviewedAt).toBe(now)
  })
  it('收藏、未練習與待複習篩選及統計互相獨立', () => {
    const progress = scheduleReview('F2L', 1, undefined, 'again', now)
    const map = new Map([[f2l.key, progress]])
    const favorites = new Set([oll.key])
    expect(filterTrainingCases([f2l, oll], 'favorites', favorites, map, now)).toEqual([oll])
    expect(filterTrainingCases([f2l, oll], 'new', favorites, map, now)).toEqual([oll])
    expect(filterTrainingCases([f2l, oll], 'due', favorites, map, now)).toEqual([])
    expect(filterTrainingCases([f2l, oll], 'due', favorites, map, progress.dueAt)).toEqual([f2l])
    expect(learningStatistics([f2l, oll], map, progress.dueAt)).toEqual({
      total: 2,
      reviewed: 1,
      familiar: 0,
      due: 1,
    })
  })
  it('隨機不連抽、指定案例、空池與單一案例皆可處理', () => {
    expect(pickTrainingCase([f2l, oll], '', f2l.key, () => 0)).toEqual(oll)
    expect(pickTrainingCase([f2l, oll], f2l.key, f2l.key)).toEqual(f2l)
    expect(pickTrainingCase([f2l], '', f2l.key)).toEqual(f2l)
    expect(pickTrainingCase([], '')).toBeUndefined()
    expect(pickTrainingCase([f2l], oll.key)).toBeUndefined()
  })
})
