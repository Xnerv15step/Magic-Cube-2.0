import type { AlgorithmCase, CaseCategory } from '../types/cube'

function normalizeNotation(value: string): string {
  return value
    .replace(/[’‘′＇]/g, "'")
    .trim()
    .replace(/\s+/g, ' ')
}

/** 僅將寬層記號的等價寫法統一；R 與 r 不等價，不能一律轉大寫。 */
function normalizeMoves(value: string): string[] {
  return normalizeNotation(value)
    .split(' ')
    .filter(Boolean)
    .map((token) =>
      token.replace(/^([udrlfb])(?=[2']?$)/, (_, face: string) => face.toUpperCase() + 'w'),
    )
}

function matchesSequence(algorithm: string, query: string): boolean {
  const moves = normalizeMoves(algorithm)
  const requested = normalizeMoves(query)
  if (!requested.length) return true
  return moves.some((_, index) => requested.every((move, offset) => moves[index + offset] === move))
}

export function filterAlgorithms(
  cases: readonly AlgorithmCase[],
  query: string,
  category: CaseCategory,
): AlgorithmCase[] {
  const term = normalizeNotation(query)
  if (!term) return [...cases]
  const code = term.toUpperCase()
  return cases.filter((item) => {
    // 單獨輸入一個面轉動時不以案例代號模糊匹配（例如 F 對 F01）。
    // PLL 代號本來就是單一字母，例如 R、U 並非完整代號。
    const aliases = [item.code, category === 'PLL' ? `${item.code}-Perm` : `${category}-${item.id}`]
    const codeMatch = aliases.some(
      (alias) =>
        alias.toUpperCase() === code || (code.length > 1 && alias.toUpperCase().includes(code)),
    )
    return codeMatch || matchesSequence(item.algorithm, term)
  })
}

export type LengthFilter = 'all' | 'short' | 'medium' | 'long'
export type AlgorithmOrder = 'default' | 'shortest' | 'longest'

/** 只計算原始字串的空白分隔記號數（含 x/y/z）；非正式 HTM，不驗證公式。 */
export function notationCount(algorithm: string): number {
  return normalizeMoves(algorithm).length
}
export function filterByLength(
  cases: readonly AlgorithmCase[],
  length: LengthFilter,
  order: AlgorithmOrder,
): AlgorithmCase[] {
  const matches = cases.filter((item) => {
    const count = notationCount(item.algorithm)
    return (
      length === 'all' ||
      (length === 'short' && count <= 8) ||
      (length === 'medium' && count >= 9 && count <= 12) ||
      (length === 'long' && count >= 13)
    )
  })
  if (order !== 'default') {
    const direction = order === 'shortest' ? 1 : -1
    matches.sort(
      (a, b) =>
        direction * (notationCount(a.algorithm) - notationCount(b.algorithm)) || a.id - b.id,
    )
  }
  return matches
}
