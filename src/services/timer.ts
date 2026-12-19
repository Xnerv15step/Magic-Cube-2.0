export type TimerState = 'idle' | 'running' | 'stopped'

/** 核心計時器不依賴 Vue 或 DOM，方便測試及後續改版。 */
export class Timer {
  private startedAt = 0
  private elapsedMs = 0
  private currentState: TimerState = 'idle'

  constructor(private readonly now: () => number = () => performance.now()) {}

  get state(): TimerState {
    return this.currentState
  }

  get elapsed(): number {
    // 使用單調時鐘的差值，不依賴畫面更新頻率。
    return this.state === 'running' ? Math.max(0, this.now() - this.startedAt) : this.elapsedMs
  }

  start(): void {
    if (this.state === 'running') return
    this.elapsedMs = 0
    this.startedAt = this.now()
    this.currentState = 'running'
  }

  stop(): number {
    if (this.state !== 'running') return this.elapsedMs
    // 停止瞬間重新取樣；畫面上一次顯示的數值不作為成績。
    this.elapsedMs = this.elapsed
    this.currentState = 'stopped'
    return this.elapsedMs
  }

  reset(): void {
    this.elapsedMs = 0
    this.startedAt = 0
    this.currentState = 'idle'
  }
}

export function formatTime(durationMs: number): string {
  const hundredths = Math.max(0, Math.floor(durationMs / 10))
  const minutes = Math.floor(hundredths / 6000)
  const seconds = Math.floor(hundredths / 100) % 60
  const fractions = hundredths % 100
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(fractions).padStart(2, '0')}`
}
