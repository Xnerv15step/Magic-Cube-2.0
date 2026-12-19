import { test, expect } from '@playwright/test'
import { navigateCategory } from './navigation'

test('公式瀏覽、搜尋和網址可直接開啟', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('./')
  await navigateCategory(page, 'F2L')
  await expect(page.locator('.formula-card')).toHaveCount(41)
  await expect(page.locator('.case-image img').first()).toBeVisible()
  await expect
    .poll(() =>
      page
        .locator('.case-image img')
        .first()
        .evaluate((image: HTMLImageElement) => image.naturalWidth),
    )
    .toBeGreaterThan(0)
  await page.getByRole('searchbox').fill('F01')
  await expect(page.locator('.formula-card')).toHaveCount(1)
  await page.getByRole('searchbox').fill('不存在')
  await expect(page.getByText('找不到符合條件的公式。')).toBeVisible()
  await navigateCategory(page, 'OLL')
  await expect(page.locator('.formula-card')).toHaveCount(57)
  await page.reload()
  await expect(page.locator('.formula-card')).toHaveCount(57)
  await navigateCategory(page, 'PLL')
  await expect(page.locator('.formula-card')).toHaveCount(21)
  expect(errors).toEqual([])
})

test('計時、長按空白鍵、防止打亂及放棄確認', async ({ page }) => {
  await page.goto('./')
  await page.locator('h1').click()
  await page.keyboard.down('Space')
  await expect(page.getByRole('button', { name: '停止' })).toBeVisible()
  await page.keyboard.down('Space')
  await page.keyboard.up('Space')
  await expect(page.getByRole('button', { name: '停止' })).toBeVisible()
  await expect(page.getByRole('button', { name: '換一個打亂' })).toBeDisabled()
  page.once('dialog', (dialog) => dialog.dismiss())
  await page.getByRole('link', { name: '公式庫', exact: true }).click()
  await expect(page.getByRole('button', { name: '停止' })).toBeVisible()
  await page.locator('h1').click()
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: '重新開始' })).toBeVisible()
  await expect(page.getByRole('button', { name: '換一個打亂' })).toBeEnabled()
  await expect(page.getByText(/完成時間：/)).toBeVisible()
})

test('主題偏好與複製失敗回饋', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('denied')) },
    })
  })
  await page.goto('./')
  await page.getByRole('button', { name: '切換深色模式' }).click()
  await expect(page.locator('body')).toHaveClass(/dark-mode/)
  await page.reload()
  await expect(page.locator('body')).toHaveClass(/dark-mode/)
  await navigateCategory(page, 'PLL')
  await page.locator('.case-algorithm').first().click()
  await expect(page.getByRole('status')).toContainText('複製失敗')
  await page.locator('.case-algorithm').nth(1).click()
  await expect(page.getByRole('status')).toHaveCount(1)
})

test('手機版可展開並完整捲動說明，無水平溢出', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('./')
  await page.getByRole('button', { name: '轉法說明' }).click()
  const panel = page.locator('#notation-panel')
  await expect(panel).toHaveAttribute('open', '')
  await panel.locator('.notation-body').evaluate((element) => {
    element.scrollTop = element.scrollHeight
  })
  await expect(panel.getByText('x,y,z')).toBeInViewport()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('button', { name: '關閉轉法說明' }).click()
  await expect(panel).toHaveCount(0)
  await navigateCategory(page, 'F2L')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('完成複製後才顯示成功；外部資源失效時仍可使用公式', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (value: string) => {
          document.body.dataset.copied = value
        },
      },
    })
  })
  await page.route('**/images/f2l/F01.png', (route) => route.abort())
  await page.goto('./#/f2l')
  await expect(page.getByRole('img', { name: 'F01 情境圖無法載入' })).toBeVisible()
  await page.locator('.case-algorithm').first().click()
  await expect(page.getByRole('status')).toContainText('已複製公式')
  await expect(page.locator('body')).toHaveAttribute('data-copied', "U R U' R'")
})
