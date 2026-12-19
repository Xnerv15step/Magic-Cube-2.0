import { describe, expect, it } from 'vitest'
import { Timer, formatTime } from '../src/services/timer'

describe('計時器', () => {
  it('使用停止當下的經過時間，而非上一個畫面更新值', () => {
    let now = 100
    const timer = new Timer(() => now)
    timer.start()
    now = 1123
    expect(timer.elapsed).toBe(1023)
    now = 1139
    expect(timer.stop()).toBe(1039)
    now = 5000
    expect(timer.elapsed).toBe(1039)
    expect(timer.state).toBe('stopped')
  })
  it('防止重複開始，且可重新開始及重置', () => {
    let now = 20
    const timer = new Timer(() => now)
    expect(timer.stop()).toBe(0)
    timer.start()
    now = 30
    timer.start()
    now = 50
    expect(timer.stop()).toBe(30)
    timer.start()
    now = 75
    expect(timer.stop()).toBe(25)
    timer.reset()
    expect(timer.elapsed).toBe(0)
    expect(timer.state).toBe('idle')
  })
  it('正確顯示百分秒及跨分鐘的時間', () => {
    expect(formatTime(0)).toBe('00:00.00')
    expect(formatTime(59999)).toBe('00:59.99')
    expect(formatTime(60000)).toBe('01:00.00')
    expect(formatTime(125678)).toBe('02:05.67')
  })
})
