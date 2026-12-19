import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { navigateCategory } from './navigation'

test('可選觀察模式、+2/DNF 判定、判定修正及重新整理', async ({ page }) => {
  await page.clock.install()
  await page.goto('./')
  await page.getByLabel('15 秒觀察模式').check()
  await page.getByRole('button', { name: '開始觀察 (Space)' }).click()
  await expect(page.getByLabel('觀察倒數')).toBeVisible()
  await expect(page.getByLabel('打亂步數')).toBeDisabled()
  await expect(page.getByRole('button', { name: '換一個打亂' })).toBeDisabled()
  await page.clock.fastForward(15100)
  await expect(page.locator('#main-timer')).toHaveText('+2')
  await page.getByRole('button', { name: '開始還原 (Space)' }).click()
  await page.clock.fastForward(500)
  await page.getByRole('button', { name: '停止' }).click()
  await expect(page.locator('#main-timer')).toContainText('(+2)')

  await page.getByRole('button', { name: '開始觀察 (Space)' }).click()
  await page.clock.fastForward(17100)
  await expect(page.locator('#main-timer')).toHaveText('DNF')
  await page.getByRole('button', { name: '開始還原 (Space)' }).click()
  await page.getByRole('button', { name: '停止' }).click()
  await expect(page.locator('#main-timer')).toHaveText('DNF')

  await page.getByRole('link', { name: '練習紀錄', exact: true }).click()
  await expect(page.locator('.history-row')).toHaveCount(2)
  await expect(page.locator('.history-row').first().locator('strong')).toHaveText('DNF')
  await expect(page.locator('.history-row').nth(1).locator('strong')).toContainText('(+2)')
  await page.getByLabel('手動判定').first().selectOption('none')
  await expect(page.locator('.history-row').first().locator('strong')).not.toHaveText('DNF')
  await page.reload()
  await expect(page.getByLabel('手動判定').first()).toHaveValue('none')
  await expect(page.getByLabel('手動判定').nth(1)).toHaveValue('plus2')

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: '匯出 JSON' }).click(),
  ])
  const backup = JSON.parse(await readFile(await download.path(), 'utf8'))
  expect(backup.version).toBe(3)
  expect(backup.solves).toHaveLength(2)
  expect(backup.solves.map((item: { penalty: string }) => item.penalty).sort()).toEqual([
    'none',
    'plus2',
  ])
  expect(backup.solves.every((item: { inspectionMs: number }) => item.inspectionMs >= 15000)).toBe(
    true,
  )
})
test('取消觀察不新增紀錄、步數可設定且重新整理保留', async ({ page }) => {
  await page.goto('./')
  await page.getByLabel('打亂步數').selectOption('25')
  expect((await page.locator('#current-scramble').innerText()).trim().split(/\s+/)).toHaveLength(25)
  await page.getByLabel('15 秒觀察模式').check()
  await page.getByRole('button', { name: '開始觀察 (Space)' }).click()
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: '取消本次練習' }).click()
  await expect(page.getByRole('button', { name: '開始觀察 (Space)' })).toBeVisible()
  await page.getByRole('link', { name: '練習紀錄', exact: true }).click()
  await expect(page.getByText('目前場次尚無計時紀錄。')).toBeVisible()
  await page.getByRole('link', { name: '計時器', exact: true }).click()
  await page.reload()
  await expect(page.getByLabel('打亂步數')).toHaveValue('25')
  await expect(page.getByLabel('15 秒觀察模式')).toBeChecked()
})
test('v1 IndexedDB 既有場次、成績、收藏完整遷移', async ({ page }) => {
  // 在同來源建立上一版的實際資料庫，然後才載入新版應用程式。
  await page.route('**/legacy-seed', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<html>legacy seed</html>' }),
  )
  await page.goto('./legacy-seed')
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const opening = indexedDB.open('magic-cube-practice', 1)
        opening.onupgradeneeded = () => {
          const db = opening.result
          const sessions = db.createObjectStore('sessions', { keyPath: 'id' })
          sessions.add({ id: 'default', name: '舊版場次', createdAt: 0 })
          const solves = db.createObjectStore('solves', { keyPath: 'id' })
          solves.createIndex('sessionId', 'sessionId')
          solves.createIndex('createdAt', 'createdAt')
          solves.add({
            id: 'legacy-1',
            sessionId: 'default',
            durationMs: 12345,
            scramble: 'R U',
            createdAt: 1000,
          })
          db.createObjectStore('favorites', { keyPath: 'key' }).add({
            key: 'F2L:1',
            category: 'F2L',
            caseId: 1,
            createdAt: 1000,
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
  await expect(page.getByLabel('目前場次').locator('option:checked')).toHaveText('舊版場次')
  await expect(page.locator('.history-row')).toHaveCount(1)
  await expect(page.locator('.history-row strong')).toHaveText('00:12.34')
  await expect(page.getByLabel('手動判定')).toHaveValue('none')
  await navigateCategory(page, 'F2L')
  await expect(page.getByRole('button', { name: '取消收藏 F01' })).toBeVisible()
})
test('公式依記號數交叉篩選與排序，清除回復原始 41 筆', async ({ page }) => {
  await page.goto('./#/f2l')
  await page.getByLabel('記號數', { exact: true }).selectOption('short')
  const short = await page.locator('.case-length').allTextContents()
  expect(short.length).toBeGreaterThan(0)
  expect(short.every((label) => Number(label.split(' ')[0]) <= 8)).toBe(true)
  await page.getByLabel('排序', { exact: true }).selectOption('longest')
  const sorted = (await page.locator('.case-length').allTextContents()).map((label) =>
    Number(label.split(' ')[0]),
  )
  expect(sorted).toEqual([...sorted].sort((a, b) => b - a))
  await page.getByRole('button', { name: '清除篩選' }).click()
  await expect(page.locator('.formula-card')).toHaveCount(41)
})

test('手機顯示罰時及有紀錄的歷史頁，不水平溢出', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.clock.install()
  await page.goto('./')
  await page.getByLabel('15 秒觀察模式').check()
  await page.getByRole('button', { name: '開始觀察 (Space)' }).click()
  await page.clock.fastForward(15100)
  await page.getByRole('button', { name: '開始還原 (Space)' }).click()
  await page.getByRole('button', { name: '停止' }).click()
  await expect(page.locator('#main-timer')).toContainText('(+2)')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('link', { name: '練習紀錄', exact: true }).click()
  await expect(page.locator('.history-row')).toHaveCount(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
