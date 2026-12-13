import { expect, type Page } from '@playwright/test'

/** Fresh browser context = empty IndexedDB → welcome screen. Start with the example list. */
export async function start(page: Page, lang: 'en' | 'de' = 'en') {
  await page.goto('/')
  await page.locator('.chip', { hasText: lang === 'de' ? 'Deutsch' : 'English' }).click()
  await page
    .getByRole('button', {
      name: lang === 'de' ? 'Mit Beispielliste starten' : 'Start with example list',
    })
    .click()
  await expect(page.locator('.row').first()).toBeVisible()
}

export const row = (page: Page, name: string) =>
  page
    .locator('.row')
    .filter({ has: page.locator('.row-name', { hasText: new RegExp(`^${name}$`) }) })

export const groupNames = (page: Page) => page.locator('.group-head h2').allTextContents()

export async function shopRows(page: Page) {
  return page.locator('.rows .row-name').allTextContents()
}

export async function noHorizontalOverflow(page: Page) {
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(width).toBeLessThanOrEqual(360)
}

/** Touch long-press via pointer events (what Firefox on Android sends). */
export async function longPress(page: Page, name: string) {
  const target = row(page, name).locator('.row-main')
  const box = (await target.boundingBox())!
  const at = {
    clientX: box.x + 40,
    clientY: box.y + box.height / 2,
    button: 0,
    pointerType: 'touch',
    isPrimary: true,
  }
  await target.dispatchEvent('pointerdown', at)
  await page.waitForTimeout(650)
  await target.dispatchEvent('pointerup', at)
  await target.dispatchEvent('click', at)
}
