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
