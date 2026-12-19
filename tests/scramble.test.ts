import { describe, expect, it } from 'vitest'
import { generateScramble } from '../src/services/scramble'

describe('練習打亂', () => {
  it('產生 20 個有效的面轉動，無相鄰同面或連續三個同軸轉動', () => {
    const axis = (move: string) => ['UD', 'LR', 'FB'].findIndex((pair) => pair.includes(move[0]!))
    for (let i = 0; i < 500; i++) {
      const moves = generateScramble().split(' ')
      expect(moves).toHaveLength(20)
      for (let j = 0; j < moves.length; j++) {
        const move = moves[j]!
        expect(move).toMatch(/^[UDLRFB][2']?$/)
        if (j > 0) expect(move[0]).not.toBe(moves[j - 1]![0])
        if (j > 1)
          expect(axis(move) === axis(moves[j - 1]!) && axis(move) === axis(moves[j - 2]!)).toBe(
            false,
          )
      }
    }
  })
  it('可注入固定亂數來源而不會卡在拒絕取樣迴圈', () => {
    expect(generateScramble(3, () => 0)).toBe('U D L')
    expect(generateScramble(0)).toBe('')
    expect(() => generateScramble(-1)).toThrow(RangeError)
  })
})
