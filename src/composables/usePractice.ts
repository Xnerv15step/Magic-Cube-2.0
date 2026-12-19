import {
  computed,
  inject,
  onMounted,
  onUnmounted,
  provide,
  ref,
  shallowRef,
  type InjectionKey,
} from 'vue'
import * as db from '../db/practiceDb'
import {
  DEFAULT_SESSION,
  DEFAULT_SESSION_ID,
  favoriteKey,
  type PracticeData,
  type Solve,
  type SolvePenalty,
  type ReviewRating,
} from '../types/practice'
import type { CaseCategory } from '../types/cube'
import { readSetting, writeSetting } from '../utils/storage'

function uid() {
  return typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : Array.from(crypto.getRandomValues(new Uint8Array(16)), (value) =>
        value.toString(16).padStart(2, '0'),
      ).join('')
}

function createPractice() {
  const data = shallowRef<PracticeData>({
    sessions: [DEFAULT_SESSION],
    solves: [],
    favorites: [],
    learning: [],
  })
  const ready = ref(false)
  const error = ref('')
  const busyCount = ref(0)
  const busy = computed(() => busyCount.value > 0)
  // 使用淺層 ref；IndexedDB 無法 structured clone Vue Proxy。
  const pending = shallowRef<Solve[]>([])
  const selected = ref(readSetting('practice-session') ?? DEFAULT_SESSION_ID)
  const activeSession = computed(
    () =>
      data.value.sessions.find((s) => s.id === selected.value) ??
      data.value.sessions.find((s) => s.id === DEFAULT_SESSION_ID) ??
      DEFAULT_SESSION,
  )
  const favoriteKeys = computed(() => new Set(data.value.favorites.map((item) => item.key)))
  const learningByKey = computed(() => new Map(data.value.learning.map((item) => [item.key, item])))
  let tail: Promise<unknown> = Promise.resolve()

  function selectSession(id: string) {
    if (data.value.sessions.some((s) => s.id === id)) {
      selected.value = id
      writeSetting('practice-session', id)
    }
  }
  async function reload() {
    data.value = await db.readPracticeData()
    ready.value = true
    error.value = ''
  }
  // 序列化資料庫操作及快照更新，避免同一分頁的快速連續操作造成資料回退。
  function enqueue<T>(action: () => Promise<T>): Promise<T | null> {
    busyCount.value++
    const job = tail.then(async () => {
      try {
        return await action()
      } catch {
        error.value = '本地資料庫暫時無法讀寫。請確認瀏覽器儲存空間或權限，再重試。'
        return null
      } finally {
        busyCount.value--
      }
    })
    tail = job
    return job
  }
  const refresh = () =>
    enqueue(async () => {
      await reload()
      return true
    })
  async function addSession(name: string) {
    const session = { id: uid(), name: name.trim().slice(0, 60), createdAt: Date.now() }
    if (!session.name) return false
    const result = await enqueue(async () => {
      await db.saveSession(session)
      await reload()
      return true
    })
    if (result) selectSession(session.id)
    return Boolean(result)
  }
  async function renameSession(id: string, name: string) {
    const session = data.value.sessions.find((s) => s.id === id)
    if (!session || !name.trim()) return false
    return Boolean(
      await enqueue(async () => {
        await db.saveSession({ ...session, name: name.trim().slice(0, 60) })
        await reload()
        return true
      }),
    )
  }
  async function retryPending() {
    return enqueue(async () => {
      // 已確認持久化才從待儲存清單移除；同 ID 重試不會新增重複時間。
      for (const solve of [...pending.value]) {
        await db.saveSolve(solve)
        pending.value = pending.value.filter((item) => item.id !== solve.id)
      }
      await reload()
      return true
    })
  }
  function recordSolve(
    result: Pick<Solve, 'durationMs' | 'penalty' | 'inspectionMs'>,
    scramble: string,
    sessionId: string,
  ) {
    const solve: Solve = {
      id: uid(),
      durationMs: Math.floor(result.durationMs),
      penalty: result.penalty,
      inspectionMs: result.inspectionMs === null ? null : Math.floor(result.inspectionMs),
      scramble,
      sessionId,
      createdAt: Date.now(),
    }
    pending.value = [...pending.value, solve]
    return retryPending()
  }
  function setSolvePenalty(id: string, penalty: SolvePenalty) {
    return enqueue(async () => {
      await db.updateSolvePenalty(id, penalty)
      await reload()
      return true
    })
  }
  function removeSolve(id: string) {
    return enqueue(async () => {
      await db.deleteSolve(id)
      await reload()
      return true
    })
  }
  function toggleFavorite(category: CaseCategory, caseId: number) {
    const key = favoriteKey(category, caseId)
    return enqueue(async () => {
      const selected = !favoriteKeys.value.has(key)
      await db.saveFavorite({ key, category, caseId, createdAt: Date.now() }, selected)
      await reload()
      return true
    })
  }
  function rateCase(category: CaseCategory, caseId: number, rating: ReviewRating) {
    return enqueue(async () => {
      const progress = await db.reviewCase(category, caseId, rating, Date.now())
      // 交易已完成，更新本地快照；即使後續重新讀取失敗也不要求重評，避免重複計次。
      data.value = {
        ...data.value,
        learning: [...data.value.learning.filter((item) => item.key !== progress.key), progress],
      }
      error.value = ''
      return progress
    })
  }
  async function exportBackup() {
    // 匯出以資料庫當下快照為準，不包含尚未寫入的成績。
    return enqueue(async () => {
      // 備份驗證只在使用備份功能時載入，首頁計時不需要這個模組。
      const { createBackup } = await import('../services/backup')
      return createBackup(await db.readPracticeData())
    })
  }
  async function importBackup(contents: string) {
    const { parseBackup } = await import('../services/backup')
    const backup = parseBackup(contents)
    return enqueue(async () => {
      const counts = await db.mergePracticeData(backup)
      await reload()
      return counts
    })
  }

  function beforeUnload(event: BeforeUnloadEvent) {
    if (pending.value.length) {
      event.preventDefault()
      event.returnValue = ''
    }
  }
  onMounted(() => {
    void refresh()
    window.addEventListener('focus', refresh)
    window.addEventListener('beforeunload', beforeUnload)
  })
  onUnmounted(() => {
    window.removeEventListener('focus', refresh)
    window.removeEventListener('beforeunload', beforeUnload)
  })

  return {
    data,
    ready,
    error,
    busy,
    pending,
    activeSession,
    favoriteKeys,
    learningByKey,
    selectSession,
    addSession,
    renameSession,
    recordSolve,
    retryPending,
    removeSolve,
    setSolvePenalty,
    toggleFavorite,
    rateCase,
    exportBackup,
    importBackup,
    refresh,
  }
}
const key: InjectionKey<ReturnType<typeof createPractice>> = Symbol('practice')
export function providePractice() {
  const practice = createPractice()
  provide(key, practice)
  return practice
}
export function usePractice() {
  const practice = inject(key)
  if (!practice) throw new Error('本地練習資料尚未初始化')
  return practice
}
