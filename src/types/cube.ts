/** 公式編號在各分類內獨立；公式及識別碼保持穩定，情境圖來源另行記錄。 */
export type CaseCategory = 'F2L' | 'OLL' | 'PLL'

export interface AlgorithmCase {
  id: number
  code: string
  image: string
  algorithm: string
}
