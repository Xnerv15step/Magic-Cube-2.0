const faces = ['U', 'D', 'L', 'R', 'F', 'B'] as const
type Face = (typeof faces)[number]
const modifiers = ['', "'", '2'] as const
const axes: Record<Face, number> = { U: 0, D: 0, L: 1, R: 1, F: 2, B: 2 }

/**
 * 產生休閒練習用的 20 步打亂。
 * 同軸最多連續兩個不同面，避免 R L R' 之類可化簡序列。
 * 這不是均勻隨機狀態或正式競賽打亂，之後另行評估 cubing.js。
 */
export function generateScramble(length = 20, random: () => number = Math.random): string {
  if (!Number.isInteger(length) || length < 0 || length > 1000) {
    throw new RangeError('無效的打亂步數')
  }
  const result: string[] = []
  let last: Face | undefined
  let axisRun = 0
  for (let i = 0; i < length; i++) {
    const allowed = faces.filter(
      (face) => face !== last && (last === undefined || axes[face] !== axes[last] || axisRun < 2),
    )
    const face = allowed[Math.floor(random() * allowed.length)]!
    const modifier = modifiers[Math.floor(random() * modifiers.length)]!
    axisRun = last !== undefined && axes[face] === axes[last] ? axisRun + 1 : 1
    result.push(face + modifier)
    last = face
  }
  return result.join(' ')
}
