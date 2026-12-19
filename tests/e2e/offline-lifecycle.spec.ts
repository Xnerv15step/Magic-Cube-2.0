import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'

test('離線下載校驗失敗可重試，新版等待舊分頁結束才切換', async ({ page, context }) => {
  test.setTimeout(60000)
  let corrupt = true
  let nextVersion = false
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? '/', 'http://localhost').pathname
    if (path === '/observer') {
      response.setHeader('Content-Type', 'text/html')
      response.end('<title>Observer</title>')
      return
    }
    if (!path.startsWith('/app/')) {
      response.writeHead(404).end()
      return
    }
    const file = path.slice('/app/'.length) || 'index.html'
    const mime = file.endsWith('.js')
      ? 'text/javascript'
      : file.endsWith('.css')
        ? 'text/css'
        : file.endsWith('.png')
          ? 'image/png'
          : 'text/html'
    response.setHeader('Content-Type', mime)
    response.setHeader('Cache-Control', 'no-store')
    try {
      const body = readFileSync(join(process.cwd(), 'dist', file))
      if (file === 'images/f2l/F01.png' && corrupt) {
        // 模擬 CDN 回傳成功狀態但內容不是預期的圖片。
        response.end('wrong content')
      } else if (file === 'sw.js' && nextVersion) {
        // 只改 worker 版本；靜態產物與雜湊仍相同，測試生命週期。
        response.end(
          body
            .toString()
            .replace(/const revision = '[^']+'/, "const revision = 'test-next-version'"),
        )
      } else {
        response.end(body)
      }
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Test server unavailable')
  const base = 'http://127.0.0.1:' + address.port
  try {
    await page.goto(base + '/app/#/guide')
    await page.getByRole('button', { name: '下載離線資源' }).click()
    await expect(page.getByText('離線資源下載失敗，請稍後重試。')).toBeVisible({ timeout: 20000 })
    expect(await page.evaluate(() => caches.keys())).toEqual([])
    corrupt = false
    await page.getByRole('button', { name: '下載離線資源' }).click()
    await expect(page.getByText('離線資源已就緒。')).toBeVisible({ timeout: 25000 })
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
    nextVersion = true
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.getRegistration())?.update()
    })
    await expect
      .poll(
        () =>
          page.evaluate(
            async () => (await navigator.serviceWorker.getRegistration())?.waiting?.state,
          ),
        { timeout: 20000 },
      )
      .toBe('installed')
    expect((await page.evaluate(() => caches.keys())).length).toBe(2)
    // 保留範圍外頁面觀察快取；關閉舊版唯一受控分頁後才清除舊版。
    const observer = await context.newPage()
    await observer.goto(base + '/observer')
    await page.close()
    await expect
      .poll(() => observer.evaluate(() => caches.keys()), { timeout: 20000 })
      .toEqual([base.replace(/^/, 'magic-cube-offline:') + '/app/:test-next-version'])
    const reopened = await context.newPage()
    await context.setOffline(true)
    await reopened.goto(base + '/app/#/guide')
    await expect(reopened.getByRole('heading', { name: 'CFOP 學習指南' })).toBeVisible()
    await expect(reopened.getByText('離線資源已就緒。')).toBeVisible()
    await context.setOffline(false)
    await reopened.close()
    await observer.close()
  } finally {
    server.closeAllConnections()
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }
})
