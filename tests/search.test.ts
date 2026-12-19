import { describe, expect, it } from 'vitest'
import { filterAlgorithms, filterByLength, notationCount } from '../src/services/search'
import type { AlgorithmCase } from '../src/types/cube'

const cases: AlgorithmCase[] = [
  { id: 1, code: 'F01', image: 'x.png', algorithm: "R U R'" },
  { id: 2, code: 'F02', image: 'y.png', algorithm: "r U Rw'" },
  { id: 3, code: 'F03', image: 'z.png', algorithm: 'R2 U2' },
]
const codes = (query: string) => filterAlgorithms(cases, query, 'F2L').map((item) => item.code)

describe('公式搜尋', () => {
  it('案例代號不區分大小寫並支援舊文件的編號範例', () => {
    expect(codes('f01')).toEqual(['F01'])
    expect(codes('F2L-2')).toEqual(['F02'])
  })
  it('保留面轉與寬層轉動的語意，搜尋完整 token', () => {
    expect(codes('R U')).toEqual(['F01'])
    expect(codes('r U')).toEqual(['F02'])
    expect(codes("Rw U Rw'")).toEqual(['F02'])
    expect(codes('R')).toEqual(['F01'])
  })
  it('支援不同撇號、空白和沒有結果', () => {
    expect(codes('  U   R’ ')).toEqual(['F01'])
    expect(codes('')).toEqual(['F01', 'F02', 'F03'])
    expect(codes('no matches')).toEqual([])
  })
})

describe('記號數篩選', () => {
  it('空白分隔記號，含換面及半轉，不驗證公式', () => {
    expect(notationCount(" y  R U2 Rw' ")).toBe(4)
    expect(notationCount('')).toBe(0)
  })
  it('長度閾值、排序與原始資料不變', () => {
    const list = [8, 9, 12, 13].map((length, index) => ({
      id: index + 1,
      code: 'X',
      algorithm: Array(length).fill('R').join(' '),
      image: '',
    }))
    expect(filterByLength(list, 'short', 'default').map((item) => item.id)).toEqual([1])
    expect(filterByLength(list, 'medium', 'longest').map((item) => item.id)).toEqual([3, 2])
    expect(filterByLength(list, 'long', 'default').map((item) => item.id)).toEqual([4])
    expect(list.map((item) => item.id)).toEqual([1, 2, 3, 4])
  })
})
