const scope = () => new URL('./', document.baseURI).href
const cachePrefix = () => 'magic-cube-offline:' + scope() + ':'

export function supportsOffline() {
  return import.meta.env.PROD && 'serviceWorker' in navigator && 'caches' in window
}

async function registration() {
  const current = await navigator.serviceWorker.getRegistration(scope())
  // 較上層網站的 Service Worker 不屬於本專案，不登出或清除它。
  return current?.scope === scope() ? current : undefined
}

function askWorker(
  worker: ServiceWorker,
  message = 'magic-cube-offline-status',
  timeoutMs = 4000,
): Promise<boolean> {
  return new Promise((resolve) => {
    const channel = new MessageChannel()
    const finish = (ready: boolean) => {
      clearTimeout(timeout)
      channel.port1.close()
      resolve(ready)
    }
    const timeout = window.setTimeout(() => finish(false), timeoutMs)
    channel.port1.onmessage = (event: MessageEvent<unknown>) => finish(event.data === true)
    try {
      worker.postMessage(message, [channel.port2])
    } catch {
      finish(false)
    }
  })
}

export type OfflineState = 'unsupported' | 'disabled' | 'downloading' | 'ready' | 'incomplete'

export async function offlineState(): Promise<OfflineState> {
  if (!supportsOffline()) return 'unsupported'
  const current = await registration()
  if (current?.active && (await askWorker(current.active))) return 'ready'
  if (current?.installing || current?.waiting) return 'downloading'
  return current ? 'incomplete' : 'disabled'
}

async function waitForInstall(current: ServiceWorkerRegistration) {
  const worker = current.installing ?? current.waiting ?? current.active
  if (!worker) throw new Error('找不到離線安裝程序')
  await new Promise<void>((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timeout)
      worker.removeEventListener('statechange', inspect)
    }
    const inspect = () => {
      if (worker.state === 'activated') {
        cleanup()
        resolve()
      } else if (worker.state === 'redundant') {
        cleanup()
        reject(new Error('離線資源下載失敗，請稍後重試。'))
      }
    }
    const timeout = window.setTimeout(() => {
      cleanup()
      reject(new Error('離線資源仍未完成，請檢查連線後再試。'))
    }, 120000)
    worker.addEventListener('statechange', inspect)
    inspect()
  })
}

export async function disableOffline() {
  const current = await registration()
  await current?.unregister()
  for (const key of await caches.keys()) {
    if (key.startsWith(cachePrefix())) await caches.delete(key)
  }
}

export async function enableOffline() {
  let current = await registration()
  if (current?.active && (await askWorker(current.active))) return
  // 安裝被取消或失敗後，某些環境會暫時留下沒有 worker 的 registration。
  if (
    current &&
    !current.active &&
    !current.waiting &&
    (!current.installing || current.installing.state === 'redundant')
  ) {
    await current.unregister()
    current = undefined
  }
  const created =
    current ??
    (await navigator.serviceWorker.register(new URL('sw.js', scope()), {
      scope: scope(),
      updateViaCache: 'none',
    }))
  // 瀏覽器可能保留仍控制此頁的已解除註冊 worker，重啟下載時直接修復其快取。
  if (created.active) {
    if (!(await askWorker(created.active, 'magic-cube-offline-repair', 120000))) {
      throw new Error('離線資源修復失敗。若網站剛更新，請關閉所有本站分頁後重試。')
    }
  } else {
    if (created.waiting) throw new Error('新版已下載，請關閉所有本站分頁後重新開啟。')
    try {
      await waitForInstall(created)
    } catch (error) {
      if (!created.installing && !created.waiting && !created.active) await created.unregister()
      throw error
    }
  }
  if ((await offlineState()) !== 'ready') throw new Error('離線資源尚未完整下載。')
}
