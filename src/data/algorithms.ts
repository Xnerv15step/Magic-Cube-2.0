import { f2lCases } from './f2lData'
import { ollCases } from './ollData'
import { pllCases } from './pllData'
import type { AlgorithmCase, CaseCategory } from '../types/cube'

export const algorithms: Record<CaseCategory, readonly AlgorithmCase[]> = {
  F2L: f2lCases,
  OLL: ollCases,
  PLL: pllCases,
}
