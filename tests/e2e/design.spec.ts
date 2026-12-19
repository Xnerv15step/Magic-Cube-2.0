import { expect, test } from '@playwright/test'
import { navigateCategory } from './navigation'

test('淺色預設、專注模式、場次統計和真實圖表資料', async ({ page }) => {
  await page.goto('./')
  await expect(page.locator('body')).not.toHaveClass(/dark-mode/)
  await expect(page.getByTestId('home-pb')).toHaveText('—')
  await page.getByRole('button', { name: '專注模式', exact: true }).click()
  await expect(page.locator('.timer-sidebar')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: '成績趨勢' })).toHaveCount(0)
  await page.getByRole('button', { name: '開始計時 (Space)' }).click()
  await page.getByRole('button', { name: '停止' }).click()
  await page.getByRole('button', { name: '結束專注模式' }).click()
  await expect(page.getByTestId('home-pb')).not.toHaveText('—')
  await expect(page.getByRole('img', { name: /有效還原時間折線圖/ })).toBeVisible()
  await page.getByText('查看圖表資料', { exact: true }).click()
  await expect(page.locator('.trend-data li')).toHaveCount(1)
  const time = await page.getByTestId('home-pb').innerText()
  await expect(page.locator('.trend-data strong')).toHaveText(time)
  await page.getByRole('link', { name: '練習紀錄', exact: true }).click()
  await page.getByLabel('手動判定').selectOption('dnf')
  await expect(page.getByText('最近的成績均為 DNF，尚無有效時間可繪製。')).toBeVisible()
  await page.getByText('查看圖表資料（DNF 不繪製）').click()
  // 等待切換後畫面反映 DNF（全 DNF 情況無折線）。
  await expect(page.locator('.trend-data strong')).toHaveText('DNF')
})

test('兩種主題、320px/768px/1440px 所有功能頁及行動導覽無水平溢出', async ({ page }) => {
  test.setTimeout(60000)
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    await page.goto('./')
    if ((await page.locator('body').getAttribute('class'))?.includes('dark-mode')) {
      await page.getByRole('button', { name: '切換淺色模式' }).click()
    }
    for (const theme of ['light', 'dark']) {
      if (theme === 'dark') await page.getByRole('button', { name: '切換深色模式' }).click()
      const noOverflow = async () => {
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
          true,
        )
      }
      await page.getByRole('link', { name: '計時器', exact: true }).click()
      await expect(page.getByRole('heading', { level: 1, name: '計時器' })).toBeVisible()
      await noOverflow()
      await navigateCategory(page, 'OLL')
      await expect(page.locator('.formula-card')).toHaveCount(57)
      await noOverflow()
      await page
        .locator('.formula-card')
        .first()
        .getByRole('link', { name: /練習 O01/ })
        .click()
      await page.getByRole('button', { name: '揭示公式' }).click()
      await noOverflow()
      await page.getByRole('link', { name: '練習紀錄', exact: true }).click()
      await expect(page.getByRole('heading', { level: 1, name: '練習紀錄' })).toBeVisible()
      await noOverflow()
      await page
        .getByRole('navigation', { name: '功能導覽' })
        .getByRole('link', { name: '學習指南' })
        .click()
      await expect(page.getByRole('heading', { name: 'CFOP 學習指南' })).toBeVisible()
      await noOverflow()
    }
  }
})

test('手機導覽 SVG 圖示與文字同時可見，收藏及主題狀態保留語意', async ({ page }) => {
  await page.goto('./')
  const nav = page.getByRole('navigation', { name: '功能導覽' })
  const timerLink = nav.getByRole('link', { name: '計時器', exact: true })
  await expect(timerLink).toHaveAttribute('aria-current', 'page')
  await expect(timerLink.locator('svg')).toBeHidden()
  await page.setViewportSize({ width: 320, height: 700 })
  await expect(nav.locator('svg')).toHaveCount(5)
  for (const svg of await nav.locator('svg').all()) {
    await expect(svg).toBeVisible()
    await expect(svg).toHaveAttribute('aria-hidden', 'true')
  }
  await expect(nav.getByRole('link')).toHaveCount(5)
  await expect(page.getByRole('button', { name: '轉法說明' }).locator('svg')).toBeVisible()
  await page.getByRole('button', { name: '切換深色模式' }).click()
  await expect(page.getByRole('button', { name: '切換淺色模式' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await navigateCategory(page, 'F2L')
  await expect(nav.getByRole('link', { name: '公式庫' })).toHaveAttribute('aria-current', 'page')
  const favorite = page.getByRole('button', { name: '收藏 F01', exact: true })
  await expect(favorite.locator('svg')).toHaveAttribute('fill', 'none')
  await favorite.click()
  const starred = page.getByRole('button', { name: '取消收藏 F01', exact: true })
  await expect(starred).toHaveAttribute('aria-pressed', 'true')
  await expect(starred.locator('svg')).toHaveAttribute('fill', 'currentColor')
  await expect(page.locator('.copy-hint svg').first()).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
