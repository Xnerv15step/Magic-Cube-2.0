import { describe, expect, it } from 'vitest'
import { createBackup, parseBackup } from '../src/services/backup'
import { DEFAULT_SESSION, type PracticeData } from '../src/types/practice'

const data: PracticeData = {
  sessions: [DEFAULT_SESSION],
  solves: [
    {
      id: 'solve-1',
      sessionId: 'default',
      durationMs: 1234,
      penalty: 'plus2',
      inspectionMs: 15100,
      scramble: "R U R'",
      createdAt: 100,
    },
  ],
  favorites: [{ key: 'F2L:1', category: 'F2L', caseId: 1, createdAt: 100 }],
  learning: [
    {
      key: 'F2L:1',
      category: 'F2L',
      caseId: 1,
      reviewCount: 2,
      streak: 1,
      lastRating: 'good',
      lastReviewedAt: 100,
      dueAt: 86400100,
    },
  ],
}
const valid = createBackup(data, 100)
describe('版本化備份', () => {
  it('完整往返所有資料', () => expect(parseBackup(JSON.stringify(valid))).toEqual(valid))
  it('拒絕非 JSON 及未知版本', () => {
    expect(() => parseBackup('bad')).toThrow()
    expect(() => parseBackup(JSON.stringify({ ...valid, version: 4 }))).toThrow()
  })
  it('拒絕無對應場次、負時間、重複 ID', () => {
    const solve = data.solves[0]!
    for (const solves of [
      [{ ...solve, sessionId: 'missing' }],
      [{ ...solve, durationMs: -10 }],
      [solve, solve],
    ]) {
      expect(() => parseBackup(JSON.stringify({ ...valid, solves }))).toThrow()
    }
  })
  it('拒絕錯誤的收藏鍵值與分類', () => {
    expect(() =>
      parseBackup(
        JSON.stringify({ ...valid, favorites: [{ ...data.favorites[0], key: 'PLL:1' }] }),
      ),
    ).toThrow()
    expect(() =>
      parseBackup(
        JSON.stringify({ ...valid, favorites: [{ ...data.favorites[0], category: 'unknown' }] }),
      ),
    ).toThrow()
  })
  it('v1 備份可升級為 v3，且不改寫原始時間及 ID', () => {
    const solve = {
      id: 'legacy',
      sessionId: 'default',
      durationMs: 3210,
      scramble: 'R U',
      createdAt: 50,
    }
    expect(parseBackup(JSON.stringify({ ...valid, version: 1, solves: [solve] })).solves).toEqual([
      { ...solve, penalty: 'none', inspectionMs: null },
    ])
  })
  it('拒絕非法判定及觀察時間', () => {
    for (const solve of [
      { ...data.solves[0], penalty: 'bad' },
      { ...data.solves[0], inspectionMs: -1 },
      { ...data.solves[0], inspectionMs: '15' },
    ])
      expect(() => parseBackup(JSON.stringify({ ...valid, solves: [solve] }))).toThrow()
  })
  it('v2 舊版保留成績判定，學習進度預設為空', () => {
    const loaded = parseBackup(JSON.stringify({ ...valid, version: 2 }))
    expect(loaded.version).toBe(3)
    expect(loaded.solves).toEqual(valid.solves)
    expect(loaded.learning).toEqual([])
  })
  it('拒絕不合法的學習進度與重複識別碼', () => {
    const record = valid.learning[0]!
    for (const learning of [
      [record, record],
      [{ ...record, key: 'OLL:1' }],
      [{ ...record, dueAt: 0 }],
      [{ ...record, reviewCount: -1 }],
      [{ ...record, lastRating: 'unknown' }],
      [{ ...record, streak: 0 }],
      [{ ...record, lastRating: 'again' }],
    ])
      expect(() => parseBackup(JSON.stringify({ ...valid, learning }))).toThrow()
  })
  it('不保留額外欄位', () => {
    const backup = parseBackup(
      JSON.stringify({ ...valid, solves: [{ ...data.solves[0], unknown: 'ignore' }] }),
    )
    expect(backup.solves).toEqual(data.solves)
  })
})
