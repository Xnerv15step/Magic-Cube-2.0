import type { AlgorithmCase, CaseCategory } from '../types/cube'
import { favoriteKey, type LearningProgress, type ReviewRating } from '../types/practice'

export const REVIEW_DAYS = [1, 3, 7, 14, 30, 60, 90] as const
export const MINUTE_MS = 60_000
const DAY_MS = 24 * 60 * MINUTE_MS
export const MAX_REVIEW_COUNT = 1_000_000

export const ratingLabels: Record<ReviewRating, string> = {
  again: '不熟悉',
  hard: '有點熟悉',
  good: '熟練',
}
export interface TrainingCase {
  key: string
  category: CaseCategory
  item: AlgorithmCase
}
export type TrainingPool = 'all' | 'favorites' | 'due' | 'new'

/** 自評式固定間隔：不熟悉 10 分鐘、有點熟悉 1 天、連續熟練逐步拉長。 */
export function scheduleReview(
  category: CaseCategory,
  caseId: number,
  previous: LearningProgress | undefined,
  rating: ReviewRating,
  now: number,
): LearningProgress {
  // 只以同一案例先前紀錄計算；時鐘向後調整不會讓紀錄日期倒退。
  const key = favoriteKey(category, caseId)
  const prior = previous?.key === key ? previous : undefined
  const lastReviewedAt = Math.max(now, prior?.lastReviewedAt ?? 0)
  const streak = rating === 'good' ? Math.min((prior?.streak ?? 0) + 1, REVIEW_DAYS.length) : 0
  const delay =
    rating === 'again'
      ? 10 * MINUTE_MS
      : rating === 'hard'
        ? DAY_MS
        : REVIEW_DAYS[streak - 1]! * DAY_MS
  return {
    key,
    category,
    caseId,
    reviewCount: Math.min(MAX_REVIEW_COUNT, (prior?.reviewCount ?? 0) + 1),
    streak,
    lastRating: rating,
    lastReviewedAt,
    dueAt: Math.min(lastReviewedAt + delay, 8.64e15),
  }
}

export function isDue(progress: LearningProgress | undefined, now: number): boolean {
  return progress !== undefined && progress.dueAt <= now
}

export function filterTrainingCases(
  cases: readonly TrainingCase[],
  pool: TrainingPool,
  favorites: ReadonlySet<string>,
  learning: ReadonlyMap<string, LearningProgress>,
  now: number,
): TrainingCase[] {
  return cases.filter((entry) => {
    const progress = learning.get(entry.key)
    return (
      pool === 'all' ||
      (pool === 'favorites' && favorites.has(entry.key)) ||
      (pool === 'due' && isDue(progress, now)) ||
      (pool === 'new' && !progress)
    )
  })
}

/** 指定案例優先；隨機模式在多於一題時不連續抽到同一個案例。 */
export function pickTrainingCase(
  cases: readonly TrainingCase[],
  selectedKey: string,
  lastKey?: string,
  random: () => number = Math.random,
): TrainingCase | undefined {
  if (selectedKey) return cases.find((entry) => entry.key === selectedKey)
  const allowed = cases.length > 1 ? cases.filter((entry) => entry.key !== lastKey) : cases
  return allowed[Math.floor(random() * allowed.length)]
}

export function learningStatistics(
  cases: readonly TrainingCase[],
  learning: ReadonlyMap<string, LearningProgress>,
  now: number,
) {
  const reviewed = cases.filter((entry) => learning.has(entry.key))
  return {
    total: cases.length,
    reviewed: reviewed.length,
    familiar: reviewed.filter((entry) => learning.get(entry.key)?.lastRating === 'good').length,
    due: reviewed.filter((entry) => isDue(learning.get(entry.key), now)).length,
  }
}
