// 由 Vite 建置時代入內容雜湊及完整檔案清單。只處理本專案靜態資源。
const revision = '__CUBE_BUILD__'
const files = /*__FILES__*/ {}
const scope = self.registration.scope
const prefix = 'magic-cube-offline:' + scope + ':'
const cacheName = prefix + revision
const entries = Object.entries(files).map(([file, digest]) => [new URL(file, scope).href, digest])
const urls = entries.map(([url]) => url)
const known = new Set(urls)
const indexUrl = new URL('index.html', scope).href

// 檢查每個產物的內容，避免部署途中把另一個版本或登入頁當作離線資源。
async function download() {
  const cache = await caches.open(cacheName)
  try {
    for (let offset = 0; offset < entries.length; offset += 8) {
      const results = await Promise.allSettled(
        entries.slice(offset, offset + 8).map(async ([url, expected]) => {
          const response = await fetch(url, { cache: 'reload', credentials: 'same-origin' })
          if (!response.ok || response.redirected) throw new Error('Offline download failed')
          const bytes = await response.clone().arrayBuffer()
          const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)))
            .map((byte) => byte.toString(16).padStart(2, '0'))
            .join('')
          if (digest !== expected) throw new Error('Offline version mismatch')
          await cache.put(url, response)
        }),
      )
      if (results.some((result) => result.status === 'rejected')) throw new Error('Download failed')
    }
  } catch (error) {
    await caches.delete(cacheName)
    throw error
  }
}
let downloading
function prepare() {
  // 相同 Service Worker 的多分頁要求共用下載，避免互相清除部分資源。
  downloading ??= download().finally(() => {
    downloading = undefined
  })
  return downloading
}

self.addEventListener('install', (event) => {
  // 不強制 skipWaiting：舊頁面仍使用舊版，避免練習中切換資源版本。
  event.waitUntil(prepare())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key)
      }
      await self.clients.claim()
    })(),
  )
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  const root = new URL(scope)
  const isEntry =
    event.request.mode === 'navigate' &&
    url.origin === root.origin &&
    (url.pathname === root.pathname || url.pathname === new URL(indexUrl).pathname)
  const key = isEntry ? indexUrl : url.href
  if (!known.has(key)) return
  // 不攔截第三方、API、非清單檔案。快取與 IndexedDB 完全獨立。
  event.respondWith(
    (async () => {
      return (await caches.match(key, { cacheName })) ?? fetch(event.request)
    })(),
  )
})

self.addEventListener('message', (event) => {
  if (!event.ports[0]) return
  if (event.data === 'magic-cube-offline-repair') {
    event.waitUntil(
      prepare().then(
        () => event.ports[0].postMessage(true),
        () => event.ports[0].postMessage(false),
      ),
    )
    return
  }
  if (event.data !== 'magic-cube-offline-status') return
  event.waitUntil(
    (async () => {
      let ready = false
      if (await caches.has(cacheName)) {
        const cache = await caches.open(cacheName)
        const keys = new Set((await cache.keys()).map((request) => request.url))
        ready = urls.every((url) => keys.has(url))
      }
      event.ports[0].postMessage(ready)
    })(),
  )
})
