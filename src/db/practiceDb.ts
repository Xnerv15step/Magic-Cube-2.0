import {
  DEFAULT_SESSION,
  type Favorite,
  type PracticeData,
  type PracticeSession,
  type Solve,
  type SolvePenalty,
  favoriteKey,
  type LearningProgress,
  type ReviewRating,
} from '../types/practice'
import type { CaseCategory } from '../types/cube'
import { scheduleReview } from '../services/learning'

const DB_NAME = 'magic-cube-practice'
const DB_VERSION = 3
const STORES = ['sessions', 'solves', 'favorites', 'learning'] as const
type StoreName = (typeof STORES)[number]
let connection: Promise<IDBDatabase> | undefined

function request<T>(operation: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    operation.onsuccess = () => resolve(operation.result)
    operation.onerror = () => reject(operation.error ?? new Error('資料庫操作失敗'))
  })
}

function open(): Promise<IDBDatabase> {
  if (connection) return connection
  connection = new Promise<IDBDatabase>((resolve, reject) => {
    const opening = indexedDB.open(DB_NAME, DB_VERSION)
    let blocked = false
    opening.onupgradeneeded = (event) => {
      const db = opening.result
      // 版本遷移只能在 upgrade transaction 內進行；未來只新增遷移，不清空使用者資料。
      if (event.oldVersion < 1) {
        db.createObjectStore('sessions', { keyPath: 'id' }).add(DEFAULT_SESSION)
        const solves = db.createObjectStore('solves', { keyPath: 'id' })
        solves.createIndex('sessionId', 'sessionId')
        solves.createIndex('createdAt', 'createdAt')
        db.createObjectStore('favorites', { keyPath: 'key' })
      }
      if (event.oldVersion === 1) {
        // v1 原本不含罰時及觀察欄位；原樣保留所有既有紀錄，再補上預設值。
        const cursorRequest = opening.transaction!.objectStore('solves').openCursor()
        cursorRequest.onsuccess = () => {
          const cursor = cursorRequest.result
          if (!cursor) return
          cursor.update({ ...cursor.value, penalty: 'none', inspectionMs: null })
          cursor.continue()
        }
      }
      if (event.oldVersion < 3) {
        // 新增獨立學習進度表，不重寫既有收藏或成績。
        const learning = db.createObjectStore('learning', { keyPath: 'key' })
        learning.createIndex('dueAt', 'dueAt')
      }
    }
    opening.onblocked = () => {
      blocked = true
      reject(new Error('資料庫被其他分頁占用，請關閉舊分頁再試。'))
    }
    opening.onerror = () => reject(opening.error)
    opening.onsuccess = () => {
      const db = opening.result
      if (blocked) {
        db.close()
        return
      }
      db.onversionchange = () => {
        db.close()
        connection = undefined
      }
      db.onclose = () => {
        connection = undefined
      }
      resolve(db)
    }
  }).catch((error: unknown) => {
    connection = undefined
    throw error
  })
  return connection
}

async function transaction<T>(
  stores: StoreName[],
  mode: IDBTransactionMode,
  action: (tx: IDBTransaction) => Promise<T>,
): Promise<T> {
  const db = await open()
  const tx = db.transaction(stores, mode)
  const completed = new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error ?? new Error('資料庫交易已取消'))
    tx.onerror = () => reject(tx.error ?? new Error('資料庫交易失敗'))
  })
  // 必須等 transaction 完成才表示已持久化；單一 request 成功不代表整筆交易成功。
  try {
    const [result] = await Promise.all([action(tx), completed])
    return result
  } catch (error) {
    try {
      tx.abort()
    } catch {
      /* 交易可能已結束 */
    }
    throw error
  }
}

export function readPracticeData(): Promise<PracticeData> {
  return transaction([...STORES], 'readonly', async (tx) => {
    const [sessions, solves, favorites, learning] = await Promise.all([
      request<PracticeSession[]>(tx.objectStore('sessions').getAll()),
      request<Solve[]>(tx.objectStore('solves').getAll()),
      request<Favorite[]>(tx.objectStore('favorites').getAll()),
      request<LearningProgress[]>(tx.objectStore('learning').getAll()),
    ])
    return { sessions, solves, favorites, learning }
  })
}

export function saveSession(session: PracticeSession): Promise<unknown> {
  return transaction(['sessions'], 'readwrite', (tx) =>
    request(tx.objectStore('sessions').put(session)),
  )
}

export function saveSolve(solve: Solve): Promise<unknown> {
  // 與 session 限制在同一交易，避免產生孤立紀錄。固定 ID 讓重試不會重複儲存。
  return transaction(['sessions', 'solves'], 'readwrite', async (tx) => {
    if (!(await request(tx.objectStore('sessions').get(solve.sessionId))))
      throw new Error('練習場次不存在')
    return request(tx.objectStore('solves').put(solve))
  })
}

/** 只更新罰時欄位，保留原始時間；不存在的 ID 不會被重新建立。 */
export function updateSolvePenalty(id: string, penalty: SolvePenalty): Promise<unknown> {
  return transaction(['solves'], 'readwrite', async (tx) => {
    const store = tx.objectStore('solves')
    const solve = await request<Solve | undefined>(store.get(id))
    if (!solve) throw new Error('成績不存在')
    return request(store.put({ ...solve, penalty }))
  })
}

export function deleteSolve(id: string): Promise<unknown> {
  return transaction(['solves'], 'readwrite', (tx) => request(tx.objectStore('solves').delete(id)))
}

export function saveFavorite(favorite: Favorite, selected: boolean): Promise<unknown> {
  return transaction(['favorites'], 'readwrite', (tx) => {
    const store = tx.objectStore('favorites')
    return selected ? request(store.put(favorite)) : request(store.delete(favorite.key))
  })
}

/** 在同一讀寫交易取得最新自評並排程，避免不同分頁同時評分覆蓋計數。 */
export function reviewCase(
  category: CaseCategory,
  caseId: number,
  rating: ReviewRating,
  now: number,
): Promise<LearningProgress> {
  return transaction(['learning'], 'readwrite', async (tx) => {
    const store = tx.objectStore('learning')
    const previous = await request<LearningProgress | undefined>(
      store.get(favoriteKey(category, caseId)),
    )
    const progress = scheduleReview(category, caseId, previous, rating, now)
    await request(store.put(progress))
    return progress
  })
}

/** 合併而不覆蓋本機相同 ID；所有新增在單一交易，錯誤時整批回滾。 */
export function mergePracticeData(
  data: PracticeData,
): Promise<{ sessions: number; solves: number; favorites: number; learning: number }> {
  return transaction([...STORES], 'readwrite', async (tx) => {
    const counts = { sessions: 0, solves: 0, favorites: 0, learning: 0 }
    for (const name of STORES) {
      const store = tx.objectStore(name)
      const keys = new Set(await request(store.getAllKeys()))
      const additions = data[name].filter((item) => !keys.has('key' in item ? item.key : item.id))
      await Promise.all(additions.map((item) => request(store.add(item))))
      counts[name] = additions.length
    }
    return counts
  })
}
