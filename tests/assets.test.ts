import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { algorithms } from '../src/data/algorithms'

type AssetRecord = {
  category: 'F2L' | 'OLL' | 'PLL'
  file: string
  sourceFile: string
  sourceSha256: string
  rotationClockwise: number
  outputSha256: string
  sideColors?: string
}

describe('教學素材來源及格式', () => {
  it('每組案例均有可追溯的 512px PNG 與完整雜湊', () => {
    const records = JSON.parse(readFileSync('docs/asset-manifest.json', 'utf8')) as AssetRecord[]
    const all = Object.values(algorithms)
      .flat()
      .map((item) => 'public/' + item.image.replace(/^\.\//, ''))
    expect(records).toHaveLength(119)
    expect(records.map((item) => item.file).sort()).toEqual(all.sort())
    expect(records.filter((item) => item.rotationClockwise !== 0)).toHaveLength(18)
    for (const item of records) {
      const bytes = readFileSync(item.file)
      expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
      expect(bytes.readUInt32BE(16)).toBe(512)
      expect(bytes.readUInt32BE(20)).toBe(512)
      expect(bytes[25]).toBe(6)
      expect(item.sourceSha256).toMatch(/^[a-f0-9]{64}$/)
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(item.outputSha256)
      expect(item.sourceFile).toMatch(/\.png$/)
      if (item.category === 'PLL') {
        expect(item.sideColors?.split('').sort().join('')).toBe('BBBGGGOOORRR')
      }
    }
  })

  it('網站提供與專案一致的授權及圖片來源', () => {
    expect(readFileSync('public/LICENSE.txt', 'utf8')).toEqual(readFileSync('LICENSE', 'utf8'))
    expect(readFileSync('public/ASSET-TERMS.txt', 'utf8')).toContain('https://1hrbld.tw/downloads/')
    expect(readFileSync('public/THIRD_PARTY_NOTICES.txt', 'utf8')).toContain('MIT License')
  })
})
