import { expect, test } from '@playwright/test'
import { navigateCategory } from './navigation'

test('學習指南、轉法搜尋、連結及手機版', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('./')
  await page.getByRole('button', { name: '轉法說明' }).click()
  await page.getByRole('link', { name: '完整學習指南' }).click()
  await expect(page.getByRole('heading', { name: 'CFOP 學習指南' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Cross（十字）' })).toBeVisible()
  await page.getByRole('searchbox', { name: '查詢轉動代號' }).fill('Rw’')
  await expect(page.locator('.guide-notation tbody tr')).toHaveCount(1)
  await expect(page.locator('.guide-notation tbody')).toContainText("Rw'")
  await expect(page.getByText('尚未下載離線資源。')).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect(
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length),
  ).toBe(0)
  await page.getByRole('link', { name: '查看 OLL 公式' }).click()
  await expect(page.locator('.formula-card')).toHaveCount(57)
})

test('手動下載後斷網重開，所有案例和訓練可用；清除離線不刪除收藏', async ({ page, context }) => {
  test.setTimeout(60000)
  await page.goto('./#/guide')
  await page.getByRole('button', { name: '下載離線資源' }).click()
  await expect(page.getByText('離線資源已就緒。')).toBeVisible({ timeout: 30000 })
  await expect
    .poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)))
    .toBe(true)
  const downloaded = await page.evaluate(async () => {
    const name = (await caches.keys()).find((key) => key.startsWith('magic-cube-offline:'))
    if (!name) return 0
    const cache = await caches.open(name)
    return (await cache.keys()).filter((request) => request.url.includes('/images/')).length
  })
  expect(downloaded).toBe(119)

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'CFOP 學習指南' })).toBeVisible()
  for (const [name, count] of [
    ['F2L', 41],
    ['OLL', 57],
    ['PLL', 21],
  ] as const) {
    await navigateCategory(page, name)
    await expect(page.locator('.formula-card')).toHaveCount(count)
    await expect
      .poll(() =>
        page
          .locator('.case-image img')
          .first()
          .evaluate((img: HTMLImageElement) => img.naturalWidth),
      )
      .toBeGreaterThan(0)
  }
  await page.locator('.favorite-button').first().click()
  await expect(page.locator('.favorite-button').first()).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('link', { name: '公式訓練' }).click()
  await page.getByRole('button', { name: '開始練習' }).click()
  await page.getByRole('button', { name: '揭示公式' }).click()
  await page.getByRole('button', { name: '熟練', exact: true }).click()
  await expect(page.getByText(/已儲存：熟練/)).toBeVisible()
  await page.getByRole('link', { name: '練習紀錄' }).click()
  await expect(page.getByRole('heading', { name: '練習紀錄' })).toBeVisible()
  await page.getByRole('link', { name: '計時器', exact: true }).click()
  await expect(page.getByRole('button', { name: '開始計時 (Space)' })).toBeVisible()
  await context.setOffline(false)
  await page.getByRole('link', { name: '學習指南' }).click()
  await page.evaluate(async () => {
    await caches.open('unrelated-site-cache')
  })
  // 模擬瀏覽器刪除一筆快取；重新下載，不清除其他網站的快取。
  await page.evaluate(async () => {
    const name = (await caches.keys()).find((key) => key.startsWith('magic-cube-offline:'))!
    const cache = await caches.open(name)
    await cache.delete((await cache.keys()).find((request) => request.url.includes('/images/'))!)
  })
  await expect(page.getByText('離線資源不完整，請重新下載。')).toBeVisible({ timeout: 10000 })
  await page.getByRole('button', { name: '下載離線資源' }).click()
  await expect(page.getByText('離線資源已就緒。')).toBeVisible({ timeout: 30000 })
  await page.getByRole('button', { name: '清除離線下載' }).click()
  await expect(page.getByText('已清除離線檔案；練習資料仍保留。')).toBeVisible()
  expect(await page.evaluate(() => caches.keys())).toEqual(['unrelated-site-cache'])
  await navigateCategory(page, 'PLL')
  await expect(page.locator('.favorite-button').first()).toHaveAttribute('aria-pressed', 'true')
  // 同一個尚未重新整理的頁面也可重新下載。
  await page.getByRole('link', { name: '學習指南' }).click()
  await page.getByRole('button', { name: '下載離線資源' }).click()
  await expect(page.getByText('離線資源已就緒。')).toBeVisible({ timeout: 30000 })
})

test('一般首頁不預載其他功能或所有圖片', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await page.goto('./')
  await expect(page.getByRole('button', { name: '開始計時 (Space)' })).toBeVisible()
  expect(
    requests.filter((url) =>
      /\/(images\/|sw\.js|assets\/(NotationPanel|notationData|GuideView|AlgorithmsView|TrainingView|HistoryView|backup)-)/.test(
        url,
      ),
    ),
  ).toEqual([])
  await page.getByRole('button', { name: '轉法說明' }).click()
  await expect(page.getByRole('heading', { name: '魔方轉動代號' })).toBeVisible()
  expect(requests.some((url) => url.includes('/assets/NotationPanel-'))).toBe(true)
})
