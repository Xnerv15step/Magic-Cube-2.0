import type { SolvePenalty } from '../types/practice'

export type TimerState = 'idle' | 'inspecting' | 'running' | 'stopped'

export const INSPECTION_LIMIT_MS = 15_000
export const INSPECTION_DNF_MS = 17_000

/** WCA A4d1/d2 的觀察時間邊界；用實際單調時鐘判斷，不依賴畫面更新。 */
export function inspectionPenalty(durationMs: number): SolvePenalty {
  return durationMs >= INSPECTION_DNF_MS
    ? 'dnf'
    : durationMs >= INSPECTION_LIMIT_MS
      ? 'plus2'
      : 'none'
}

/** 核心計時器不依賴 Vue 或 DOM，方便測試及後續改版。 */
export class Timer {
  private startedAt = 0
  private elapsedMs = 0
  private currentState: TimerState = 'idle'
  private inspectedMs: number | null = null

  constructor(private readonly now: () => number = () => performance.now()) {}

  get state(): TimerState {
    return this.currentState
  }
  get elapsed(): number {
    // 觀察與還原皆使用單調時鐘；切換階段時各自重新計時。
    return this.state === 'running' || this.state === 'inspecting'
      ? Math.max(0, this.now() - this.startedAt)
      : this.elapsedMs
  }
  get inspectionMs(): number | null {
    return this.inspectedMs
  }
  get penalty(): SolvePenalty {
    return this.inspectedMs === null ? 'none' : inspectionPenalty(this.inspectedMs)
  }
  beginInspection(): void {
    if (this.state === 'running' || this.state === 'inspecting') return
    this.elapsedMs = 0
    this.inspectedMs = null
    this.startedAt = this.now()
    this.currentState = 'inspecting'
  }
  start(): void {
    if (this.state === 'running') return
    this.inspectedMs = this.state === 'inspecting' ? this.elapsed : null
    this.elapsedMs = 0
    this.startedAt = this.now()
    this.currentState = 'running'
  }
  stop(): number {
    if (this.state !== 'running') return this.elapsedMs
    this.elapsedMs = this.elapsed
    this.currentState = 'stopped'
    return this.elapsedMs
  }
  reset(): void {
    this.elapsedMs = 0
    this.startedAt = 0
    this.inspectedMs = null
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

export function formatResult(durationMs: number, penalty: SolvePenalty): string {
  if (penalty === 'dnf') return 'DNF'
  return (
    formatTime(durationMs + (penalty === 'plus2' ? 2000 : 0)) + (penalty === 'plus2' ? ' (+2)' : '')
  )
}
