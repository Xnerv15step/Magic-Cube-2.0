import {
  favoriteKey,
  type PracticeBackup,
  type PracticeData,
  type SolvePenalty,
} from '../types/practice'

const MAX_RECORDS = 50_000
export const MAX_BACKUP_BYTES = 20 * 1024 * 1024

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function text(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max
}
function timestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 8.64e15
}
function isPenalty(value: unknown): value is SolvePenalty {
  return value === 'none' || value === 'plus2' || value === 'dnf'
}
function list(value: unknown): value is unknown[] {
  return Array.isArray(value) && value.length <= MAX_RECORDS
}

export function createBackup(data: PracticeData, now = Date.now()): PracticeBackup {
  return { format: 'magic-cube-practice', version: 2, exportedAt: now, ...data }
}

/** TS 型別只在編譯期存在；匯入的外部 JSON 必須逐筆檢驗，且全數通過後才寫入。 */
export function parseBackup(input: string): PracticeBackup {
  if (new TextEncoder().encode(input).length > MAX_BACKUP_BYTES)
    throw new Error('備份檔過大（上限 20 MB）。')
  let raw: unknown
  try {
    raw = JSON.parse(input)
  } catch {
    throw new Error('無法讀取 JSON 備份檔。')
  }
  if (
    !record(raw) ||
    raw.format !== 'magic-cube-practice' ||
    (raw.version !== 1 && raw.version !== 2) ||
    !timestamp(raw.exportedAt) ||
    !list(raw.sessions) ||
    !list(raw.solves) ||
    !list(raw.favorites)
  ) {
    throw new Error('備份格式或版本不受支援。')
  }
  const sessions: PracticeData['sessions'] = []
  const solves: PracticeData['solves'] = []
  const favorites: PracticeData['favorites'] = []
  const sessionIds = new Set<string>()
  const solveIds = new Set<string>()
  const favoriteKeys = new Set<string>()
  for (const entry of raw.sessions) {
    if (
      !record(entry) ||
      !text(entry.id, 100) ||
      !text(entry.name, 60) ||
      !timestamp(entry.createdAt) ||
      sessionIds.has(entry.id)
    )
      throw new Error('備份內有無效或重複的練習場次。')
    sessionIds.add(entry.id)
    sessions.push({ id: entry.id, name: entry.name, createdAt: entry.createdAt })
  }
  for (const entry of raw.solves) {
    if (
      !record(entry) ||
      !text(entry.id, 100) ||
      solveIds.has(entry.id) ||
      !text(entry.sessionId, 100) ||
      !sessionIds.has(entry.sessionId) ||
      !timestamp(entry.durationMs) ||
      !timestamp(entry.createdAt) ||
      !text(entry.scramble, 500)
    ) {
      throw new Error('備份內有無效或重複的計時紀錄。')
    }
    const penalty: unknown = raw.version === 1 ? 'none' : entry.penalty
    const inspectionMs: unknown = raw.version === 1 ? null : entry.inspectionMs
    if (!isPenalty(penalty) || (inspectionMs !== null && !timestamp(inspectionMs)))
      throw new Error('備份內有無效的罰時或觀察時間。')
    solveIds.add(entry.id)
    solves.push({
      id: entry.id,
      sessionId: entry.sessionId,
      durationMs: entry.durationMs,
      penalty,
      inspectionMs,
      scramble: entry.scramble,
      createdAt: entry.createdAt,
    })
  }
  for (const entry of raw.favorites) {
    if (
      !record(entry) ||
      (entry.category !== 'F2L' && entry.category !== 'OLL' && entry.category !== 'PLL') ||
      typeof entry.caseId !== 'number' ||
      !Number.isSafeInteger(entry.caseId) ||
      entry.caseId < 0 ||
      entry.key !== favoriteKey(entry.category, entry.caseId) ||
      !timestamp(entry.createdAt) ||
      favoriteKeys.has(entry.key)
    )
      throw new Error('備份內有無效或重複的公式收藏。')
    favoriteKeys.add(entry.key)
    favorites.push({
      key: entry.key,
      category: entry.category,
      caseId: entry.caseId,
      createdAt: entry.createdAt,
    })
  }
  return {
    format: 'magic-cube-practice',
    version: 2,
    exportedAt: raw.exportedAt,
    sessions,
    solves,
    favorites,
  }
}
