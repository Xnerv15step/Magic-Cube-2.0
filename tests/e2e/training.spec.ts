import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { navigateCategory } from './navigation'

test('從公式卡直接訓練、答案先隱藏、自評一次並持久化', async ({ page }) => {
  await page.goto('./#/f2l')
  await page.getByRole('link', { name: '練習 F01', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'F2L F01' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'F01 情境圖' })).toBeVisible()
  await expect(page.getByRole('button', { name: '複製訓練公式' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '熟練', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: '揭示公式' }).click()
  await expect(page.getByRole('button', { name: '複製訓練公式' })).toHaveText("U R U' R'")
  await page.getByRole('button', { name: '熟練', exact: true }).click()
  await expect(page.getByText(/已儲存：熟練/)).toBeVisible()
  await expect(page.getByRole('button', { name: '熟練', exact: true })).toBeDisabled()
  await expect(page.getByTestId('learning-reviewed')).toHaveText('1 / 41')
  await expect(page.getByTestId('learning-familiar')).toHaveText('1')
  await page.reload()
  await expect(page.getByTestId('learning-reviewed')).toHaveText('1 / 41')
  await expect(page.getByRole('button', { name: '揭示公式' })).toBeVisible()
  await expect(page.getByText('累計自評 1 次 · 熟練')).toBeVisible()
  await navigateCategory(page, 'F2L')
  const card = page
    .locator('.formula-card')
    .filter({ has: page.getByRole('link', { name: '練習 F01', exact: true }) })
  await expect(card.locator('.case-progress')).toHaveText('熟練')
})
test('待複習期限、自評後移出複習池，未練習及收藏範圍', async ({ page }) => {
  await page.clock.install()
  await page.goto('./#/f2l')
  await page.getByRole('button', { name: '收藏 F01', exact: true }).click()
  await page.getByRole('link', { name: '公式訓練' }).click()
  await expect(page.getByRole('heading', { name: '公式訓練' })).toBeVisible()
  await page.getByLabel('公式分類').selectOption('F2L')
  await page.getByLabel('練習範圍').selectOption('favorites')
  await expect(page.getByLabel('選擇案例').locator('option')).toHaveCount(2)
  await page.getByRole('button', { name: '開始練習' }).click()
  await expect(page.getByRole('heading', { name: 'F2L F01' })).toBeVisible()
  await page.getByRole('button', { name: '揭示公式' }).click()
  await page.getByRole('button', { name: '不熟悉', exact: true }).click()
  await expect(page.getByText(/已儲存：不熟悉/)).toBeVisible()
  await page.getByLabel('練習範圍').selectOption('due')
  await expect(page.getByTestId('learning-due')).toHaveText('0')
  await expect(page.getByRole('button', { name: '開始練習' })).toBeDisabled()
  await page.clock.fastForward(601000)
  await expect(page.getByTestId('learning-due')).toHaveText('1')
  await page.getByRole('button', { name: '開始練習' }).click()
  await expect(page.getByRole('heading', { name: 'F2L F01' })).toBeVisible()
  await page.getByRole('button', { name: '揭示公式' }).click()
  await page.getByRole('button', { name: '有點熟悉', exact: true }).click()
  await expect(page.getByText(/已儲存：有點熟悉/)).toBeVisible()
  await expect(page.getByTestId('learning-due')).toHaveText('0')
  await expect(page.getByText('累計自評 2 次 · 有點熟悉')).toBeVisible()
  await page.getByLabel('練習範圍').selectOption('new')
  await expect(page.getByLabel('選擇案例').locator('option')).toHaveCount(41)
  await expect(page.getByLabel('選擇案例').locator('option[value="F2L:1"]')).toHaveCount(0)
})
test('新備份包含學習進度，另一瀏覽器匯入且重複匯入不覆寫', async ({ page, browser }) => {
  await page.goto('./#/training?category=PLL&case=1')
  await expect(page.getByRole('heading', { name: 'PLL Aa' })).toBeVisible()
  await page.getByRole('button', { name: '揭示公式' }).click()
  await page.getByRole('button', { name: '熟練', exact: true }).click()
  await expect(page.getByText(/已儲存：熟練/)).toBeVisible()
  await page.getByRole('link', { name: '練習紀錄', exact: true }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: '匯出 JSON' }).click(),
  ])
  const bytes = await readFile(await download.path())
  const backup = JSON.parse(bytes.toString())
  expect(backup.version).toBe(3)
  expect(backup.learning).toMatchObject([{ key: 'PLL:1', reviewCount: 1, lastRating: 'good' }])
  const context = await browser.newContext({ baseURL: page.url().split('#')[0] })
  try {
    const other = await context.newPage()
    await other.goto('./#/history')
    for (let index = 0; index < 2; index++) {
      await other
        .getByLabel('匯入 JSON')
        .setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: bytes })
      await expect(other.getByRole('status')).toContainText('匯入完成')
      if (index === 0) await expect(other.getByRole('status')).toContainText('已新增 1 筆學習進度')
      else await expect(other.getByRole('status')).not.toContainText('已新增 1 筆學習進度')
    }
    await other.goto('./#/training?category=PLL&case=1')
    await expect(other.getByText('累計自評 1 次 · 熟練')).toBeVisible()
  } finally {
    await context.close()
  }
})
test('v2 本地成績與收藏原樣保留，新增學習資料表', async ({ page }) => {
  await page.route('**/v2-seed', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<html>version two</html>' }),
  )
  await page.goto('./v2-seed')
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const opening = indexedDB.open('magic-cube-practice', 2)
        opening.onupgradeneeded = () => {
          const db = opening.result
          db.createObjectStore('sessions', { keyPath: 'id' }).add({
            id: 'default',
            name: '舊版練習',
            createdAt: 0,
          })
          const solves = db.createObjectStore('solves', { keyPath: 'id' })
          solves.createIndex('sessionId', 'sessionId')
          solves.createIndex('createdAt', 'createdAt')
          solves.add({
            id: 'v2-1',
            sessionId: 'default',
            durationMs: 20000,
            scramble: 'R U',
            createdAt: 1,
            penalty: 'plus2',
            inspectionMs: 15500,
          })
          db.createObjectStore('favorites', { keyPath: 'key' }).add({
            key: 'F2L:1',
            category: 'F2L',
            caseId: 1,
            createdAt: 1,
          })
        }
        opening.onerror = () => reject(opening.error)
        opening.onsuccess = () => {
          opening.result.close()
          resolve()
        }
      }),
  )
  await page.goto('./#/history')
  await expect(page.locator('.history-row strong')).toHaveText('00:22.00 (+2)')
  await expect(page.getByLabel('目前場次').locator('option:checked')).toHaveText('舊版練習')
  await page.goto('./#/training?category=F2L&case=1')
  await page.getByRole('button', { name: '揭示公式' }).click()
  await page.getByRole('button', { name: '不熟悉', exact: true }).click()
  await expect(page.getByText(/已儲存：不熟悉/)).toBeVisible()
  await navigateCategory(page, 'F2L')
  await expect(page.getByRole('button', { name: '取消收藏 F01' })).toBeVisible()
})
test('手機版訓練隨機抽題不連續重複，答案區無水平溢出', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('./#/training')
  await page.getByRole('button', { name: '開始練習' }).click()
  const heading = await page.locator('#training-case-title').innerText()
  await page.getByRole('button', { name: '揭示公式' }).click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('button', { name: '下一題' }).click()
  await expect(page.locator('#training-case-title')).not.toHaveText(heading)
  await expect(page.getByRole('button', { name: '複製訓練公式' })).toHaveCount(0)
})

test('學習進度寫入失敗不先計次，成功重試只保存一次', async ({ page }) => {
  await page.addInitScript(() => {
    const original = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (
      this: IDBObjectStore,
      ...args: Parameters<IDBObjectStore['put']>
    ) {
      if (
        this.name === 'learning' &&
        !document.documentElement?.hasAttribute('data-allow-learning')
      )
        throw new Error('write blocked')
      return original.apply(this, args)
    }
  })
  await page.goto('./#/training?category=F2L&case=1')
  await page.getByRole('button', { name: '揭示公式' }).click()
  await page.getByRole('button', { name: '熟練', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('自評尚未儲存')
  await expect(page.getByTestId('learning-reviewed')).toHaveText('0 / 41')
  await expect(page.getByRole('button', { name: '熟練', exact: true })).toBeEnabled()
  await page.evaluate(() => document.documentElement.setAttribute('data-allow-learning', ''))
  await page.getByRole('button', { name: '熟練', exact: true }).click()
  await expect(page.getByText(/已儲存：熟練/)).toBeVisible()
  await expect(page.getByText('累計自評 1 次 · 熟練')).toBeVisible()
  await expect(page.getByRole('button', { name: '熟練', exact: true })).toBeDisabled()
})
