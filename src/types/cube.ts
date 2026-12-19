/** 公式編號在各分類內獨立；原始公式及情境圖不在本階段更改。 */
export type CaseCategory = 'F2L' | 'OLL' | 'PLL'

export interface AlgorithmCase {
  id: number
  code: string
  image: string
  algorithm: string
}
