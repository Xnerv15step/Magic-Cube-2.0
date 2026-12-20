import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { join } from 'node:path'

test('正式建置各路由與 119 張案例圖皆可載入，未開啟外部連線', async ({ page }) => {
  test.setTimeout(60000)
  const pageErrors: string[] = []
  const failed: string[] = []
  const requests: string[] = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  page.on('response', (response) => {
    if (response.status() >= 400) failed.push(response.url())
  })
  page.on('request', (request) => requests.push(request.url()))
  await page.goto('./')
  const origin = new URL(page.url()).origin
  for (const [hash, name, count] of [
    ['f2l', 'F2L 公式庫', 41],
    ['oll', 'OLL 公式庫', 57],
    ['pll', 'PLL 公式庫', 21],
  ] as const) {
    await page.goto('./#/' + hash)
    await expect(page.getByRole('heading', { level: 2, name })).toBeVisible()
    const images = page.locator('.formula-card img')
    await expect(images).toHaveCount(count)
    // 強制載入畫面外的 lazy image，確認瀏覽器確實能解碼所有情境圖檔。
    const valid = await images.evaluateAll(async (elements) =>
      Promise.all(
        (elements as HTMLImageElement[]).map(async (image) => {
          image.loading = 'eager'
          await image.decode()
          return image.naturalWidth === 512 && image.naturalHeight === 512
        }),
      ),
    )
    expect(valid).toEqual(Array(count).fill(true))
    await page.reload()
    await expect(images).toHaveCount(count)
  }
  for (const [hash, name] of [
    ['training?category=F2L&case=1', '公式訓練'],
    ['history', '練習紀錄'],
    ['guide', 'CFOP 學習指南'],
    ['unknown-route', '計時器'],
  ] as const) {
    await page.goto('./#/' + hash)
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
  }
  await page.goto('./#/guide')
  await expect(page.getByRole('heading', { name: '授權與素材來源' })).toBeVisible()
  for (const file of ['ASSET-TERMS.txt', 'LICENSE.txt', 'THIRD_PARTY_NOTICES.txt']) {
    const response = await page.request.get('./' + file)
    expect(response.ok()).toBe(true)
    expect(await response.text()).not.toContain('<!doctype html>')
  }
  expect(pageErrors).toEqual([])
  expect(failed).toEqual([])
  expect(requests.filter((url) => /^https?:/.test(url) && new URL(url).origin !== origin)).toEqual(
    [],
  )
})

test.describe('小尺寸觸控裝置與實際資料', () => {
  test.use({ viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true })

  test('非空場次、長名稱、歷史分頁、觸控計時及 v3 備份往返', async ({ page }) => {
    const createdAt = Date.now()
    const session = { id: 'release-session', name: '超長練習場次'.repeat(10), createdAt }
    const backup = {
      format: 'magic-cube-practice',
      version: 3,
      exportedAt: createdAt,
      sessions: [session],
      solves: Array.from({ length: 25 }, (_, index) => ({
        id: 'release-solve-' + index,
        sessionId: session.id,
        durationMs: 14000 + index * 100,
        penalty: index === 0 ? 'dnf' : index === 1 ? 'plus2' : 'none',
        inspectionMs: null,
        scramble: "R U R' U' ".repeat(40).trim(),
        createdAt: createdAt + index,
      })),
      favorites: [{ key: 'F2L:1', category: 'F2L', caseId: 1, createdAt }],
      learning: [
        {
          key: 'F2L:1',
          category: 'F2L',
          caseId: 1,
          reviewCount: 1,
          streak: 1,
          lastRating: 'good',
          lastReviewedAt: createdAt,
          dueAt: createdAt + 86400000,
        },
      ],
    }
    await page.goto('./#/history')
    await expect(page.getByLabel('匯入 JSON')).toBeEnabled()
    await page.getByLabel('匯入 JSON').setInputFiles({
      name: 'release.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(backup)),
    })
    await expect(page.getByRole('status')).toContainText('匯入完成')
    await page.getByLabel('目前場次').selectOption(session.id)
    await expect(page.locator('.history-row')).toHaveCount(20)
    await page.getByRole('button', { name: /載入更多/ }).tap()
    await expect(page.locator('.history-row')).toHaveCount(25)
    const noOverflow = async () =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= 320)).toBe(true)
    await noOverflow()
    await page.getByRole('link', { name: '計時器', exact: true }).tap()
    await expect(page.getByLabel('練習場次')).toHaveValue(session.id)
    await noOverflow()
    await expect(page.locator('.keyboard-shortcut')).toBeHidden()
    await page.getByRole('button', { name: '開始計時', exact: true }).tap()
    await page.getByRole('button', { name: '停止' }).tap()
    await page.getByRole('link', { name: '練習紀錄', exact: true }).tap()
    await expect(page.getByLabel('目前場次')).toHaveValue(session.id)
    await page.reload()
    await expect(page.getByLabel('目前場次')).toHaveValue(session.id)
    await expect(page.getByLabel('目前場次')).toBeEnabled()
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: '匯出 JSON' }).tap(),
    ])
    const exported = JSON.parse((await readFile(await download.path())).toString())
    expect(exported.solves).toHaveLength(26)
    expect(exported.solves).toEqual(expect.arrayContaining(backup.solves))
    expect(exported.favorites).toEqual(backup.favorites)
    expect(exported.learning).toEqual(backup.learning)
    await noOverflow()
  })
})

test('根目錄自訂網域的靜態產物可直接開啟、重新整理與離線計時', async ({ page, context }) => {
  test.setTimeout(60000)
  const server = createServer(async (request, response) => {
    const path = new URL(request.url ?? '/', 'http://localhost').pathname
    const name = path === '/' ? 'index.html' : path.slice(1)
    // 僅供本地測試：直接服務 dist，不使用 SPA fallback 掩蓋錯誤路徑。
    if (!/^[\w/.-]+$/.test(name) || name.includes('..')) {
      response.writeHead(404).end()
      return
    }
    try {
      const body = await readFile(join(process.cwd(), 'dist', name))
      const mime = name.endsWith('.js')
        ? 'text/javascript'
        : name.endsWith('.css')
          ? 'text/css'
          : name.endsWith('.png')
            ? 'image/png'
            : 'text/html'
      response.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'no-store' }).end(body)
    } catch {
      response.writeHead(404).end()
    }
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Test server unavailable')
  const base = 'http://127.0.0.1:' + address.port + '/'
  try {
    await page.goto(base + '#/guide')
    await expect(page.getByRole('heading', { name: 'CFOP 學習指南' })).toBeVisible()
    await page.getByRole('button', { name: '下載離線資源' }).click()
    await expect(page.getByText('離線資源已就緒。')).toBeVisible({ timeout: 30000 })
    await expect
      .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
      .toBe(true)
    await context.setOffline(true)
    await page.goto(base + '#/pll')
    await page.reload()
    await expect(page.locator('.formula-card')).toHaveCount(21)
    await expect
      .poll(() =>
        page
          .locator('.formula-card img')
          .first()
          .evaluate((image: HTMLImageElement) => image.naturalWidth),
      )
      .toBeGreaterThan(0)
    await page.getByRole('link', { name: '計時器', exact: true }).click()
    await page.getByRole('button', { name: '開始計時 (Space)' }).click()
    await page.getByRole('button', { name: '停止' }).click()
    await page.getByRole('link', { name: '練習紀錄', exact: true }).click()
    await expect(page.locator('.history-row')).toHaveCount(1)
    await page.reload()
    await expect(page.locator('.history-row')).toHaveCount(1)
  } finally {
    await context.setOffline(false)
    server.closeAllConnections()
    await new Promise<void>((resolve) => server.close(() => resolve()))
  }
})
