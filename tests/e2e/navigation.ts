import { expect, type Page } from '@playwright/test'
import type { CaseCategory } from '../../src/types/cube'

/** 與使用者相同：先進入公式庫，再選擇分類；不直接跳過導覽。 */
export async function navigateCategory(page: Page, category: CaseCategory) {
  const categoryLink = page.getByRole('link', { name: category + ' 公式庫', exact: true })
  if (!(await categoryLink.isVisible())) {
    await page
      .getByRole('navigation', { name: '功能導覽' })
      .getByRole('link', { name: '公式庫', exact: true })
      .click()
  }
  await expect(categoryLink).toBeVisible()
  if ((await categoryLink.getAttribute('aria-current')) !== 'page') await categoryLink.click()
  await expect(page.getByRole('heading', { name: category + ' 公式庫', exact: true })).toBeVisible()
}
