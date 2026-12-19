import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { algorithms } from '../src/data/algorithms'

describe('公式資料遷移（只檢查讀取與圖片路徑，不驗證公式解法）', () => {
  it('保留所有案例及其圖片檔案', () => {
    const expected = { F2L: 41, OLL: 57, PLL: 21 }
    for (const category of ['F2L', 'OLL', 'PLL'] as const) {
      const cases = algorithms[category]
      expect(cases).toHaveLength(expected[category])
      expect(new Set(cases.map((item) => item.id)).size).toBe(cases.length)
      expect(
        readdirSync(resolve('public/images', category.toLowerCase())).filter((p) =>
          p.endsWith('.png'),
        ),
      ).toHaveLength(cases.length)
      for (const item of cases) {
        expect(existsSync(resolve('public', item.image))).toBe(true)
      }
    }
  })
})
