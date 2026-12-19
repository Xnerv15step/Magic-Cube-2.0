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

export interface PracticeData {
  sessions: PracticeSession[]
  solves: Solve[]
  favorites: Favorite[]
}

export interface PracticeBackup extends PracticeData {
  format: 'magic-cube-practice'
  version: 2
  exportedAt: number
}

export function favoriteKey(category: CaseCategory, caseId: number) {
  return `${category}:${caseId}`
}
