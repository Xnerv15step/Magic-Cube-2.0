import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { navigateCategory } from './navigation'

test('計時自動儲存本次打亂、Session、重新整理後仍保留', async ({ page }) => {
  await page.goto('./#/history')
  await expect(page.getByLabel('目前場次')).toBeEnabled()
  await page.getByLabel('新增場次').fill('週末練習')
  await page.getByRole('button', { name: '新增', exact: true }).click()
  await expect(page.getByLabel('目前場次')).toHaveValue(/^(?!default$).+/)
  await page.getByLabel('重新命名').fill('週末計時')
  await page.getByRole('button', { name: '儲存名稱' }).click()
  await expect(page.getByLabel('目前場次').locator('option:checked')).toHaveText('週末計時')
  await page.getByRole('link', { name: '前往計時器' }).click()
  await expect(page.getByLabel('練習場次').locator('option:checked')).toHaveText('週末計時')
  const scramble = (await page.locator('#current-scramble').innerText()).trim()
  await page.getByRole('button', { name: '開始計時 (Space)' }).click()
  await expect(page.getByLabel('練習場次')).toBeDisabled()
  await page.getByRole('button', { name: '停止' }).click()
  await page.getByRole('link', { name: '練習紀錄', exact: true }).click()
  await expect(page.locator('.history-row')).toHaveCount(1)
  await expect(page.locator('.history-scramble')).toHaveText(scramble)
  await page.reload()
  await expect(page.locator('.history-row')).toHaveCount(1)
  await page.getByLabel('目前場次').selectOption('default')
  await expect(page.locator('.history-row')).toHaveCount(0)
  await expect(page.getByText('目前場次尚無計時紀錄。')).toBeVisible()
})

test('收藏以分類及 ID 識別，重新整理及篩選仍有效', async ({ page }) => {
  await page.goto('./#/f2l')
  const favorite = page.getByRole('button', { name: '收藏 F01', exact: true })
  await favorite.click()
  await expect(page.getByRole('button', { name: '取消收藏 F01' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await page.reload()
  await page.getByLabel('只顯示收藏').check()
  await expect(page.locator('.formula-card')).toHaveCount(1)
  await navigateCategory(page, 'OLL')
  await expect(page.getByRole('heading', { name: 'OLL 公式庫' })).toBeVisible()
  await page.getByLabel('只顯示收藏').check()
  await expect(page.locator('.formula-card')).toHaveCount(0)
  await navigateCategory(page, 'F2L')
  await expect(page.getByRole('heading', { name: 'F2L 公式庫' })).toBeVisible()
  await page.getByLabel('只顯示收藏').check()
  await page.getByRole('button', { name: '取消收藏 F01' }).click()
  await expect(page.locator('.formula-card')).toHaveCount(0)
})
test('備份下載、刪除、還原和重複匯入不重複計時', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: '開始計時 (Space)' }).click()
  await page.getByRole('button', { name: '停止' }).click()
  await page.getByRole('link', { name: '練習紀錄', exact: true }).click()
  await expect(page.locator('.history-row')).toHaveCount(1)
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: '匯出 JSON' }).click(),
  ])
  const downloadPath = await download.path()
  const contents = await readFile(downloadPath)
  const backup = JSON.parse(contents.toString())
  expect(backup.solves).toHaveLength(1)
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: /刪除 .* 紀錄/ }).click()
  await expect(page.locator('.history-row')).toHaveCount(0)
  for (let i = 0; i < 2; i++) {
    await page
      .getByLabel('匯入 JSON')
      .setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: contents })
    await expect(page.getByRole('status')).toContainText(
      `匯入完成：0 場次、${i === 0 ? 1 : 0} 筆成績、0 個收藏。`,
    )
    await expect(page.locator('.history-row')).toHaveCount(1)
  }
  await page.getByLabel('匯入 JSON').setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        ...backup,
        solves: [...backup.solves, { ...backup.solves[0], id: 'invalid', durationMs: -1 }],
      }),
    ),
  })
  await expect(page.getByRole('status')).toContainText('無效')
  await expect(page.locator('.history-row')).toHaveCount(1)
})

test('資料庫寫入失敗時仍可計時，解除限制後重試不重複', async ({ page }) => {
  await page.addInitScript(() => {
    const nativeOpen = indexedDB.open.bind(indexedDB)
    indexedDB.open = (...args: Parameters<IDBFactory['open']>) => {
      if (!document.documentElement?.hasAttribute('data-allow-storage')) throw new Error('blocked')
      return nativeOpen(...args)
    }
  })
  await page.goto('./')
  await expect(page.getByRole('alert')).toContainText('本地資料庫暫時無法讀寫')
  await page.getByRole('button', { name: '開始計時 (Space)' }).click()
  await page.getByRole('button', { name: '停止' }).click()
  await expect(page.getByRole('alert')).toContainText('1 筆成績尚未儲存')
  await page.evaluate(() => document.documentElement.setAttribute('data-allow-storage', ''))
  await page.getByRole('button', { name: '重試儲存' }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.getByRole('link', { name: '練習紀錄', exact: true }).click()
  await expect(page.locator('.history-row')).toHaveCount(1)
})
test('手機練習紀錄頁不產生水平溢出', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('./#/history')
  await expect(page.getByLabel('目前場次')).toBeEnabled()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
