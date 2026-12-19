import type { CaseCategory } from './cube'

export const DEFAULT_SESSION_ID = 'default'
export const DEFAULT_SESSION: PracticeSession = {
  id: DEFAULT_SESSION_ID,
  name: '一般練習',
  createdAt: 0,
}

export interface PracticeSession {
  id: string
  name: string
  createdAt: number
}

export type SolvePenalty = 'none' | 'plus2' | 'dnf'

export interface Solve {
  id: string
  sessionId: string
  durationMs: number
  penalty: SolvePenalty
  inspectionMs: number | null
  scramble: string
  createdAt: number
}

export interface Favorite {
  key: string
  category: CaseCategory
  caseId: number
  createdAt: number
}

export type ReviewRating = 'again' | 'hard' | 'good'

/** 一個案例的最新自評及累計進度；與收藏及計時紀錄獨立。 */
export interface LearningProgress {
  key: string
  category: CaseCategory
  caseId: number
  reviewCount: number
  streak: number
  lastRating: ReviewRating
  lastReviewedAt: number
  dueAt: number
}

export interface PracticeData {
  sessions: PracticeSession[]
  solves: Solve[]
  favorites: Favorite[]
  learning: LearningProgress[]
}

export interface PracticeBackup extends PracticeData {
  format: 'magic-cube-practice'
  version: 3
  exportedAt: number
}

export function favoriteKey(category: CaseCategory, caseId: number) {
  return `${category}:${caseId}`
}
