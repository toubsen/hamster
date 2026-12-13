import { expect, type Page } from '@playwright/test'

/** Fresh browser context = empty IndexedDB → welcome screen. Start with the example list. */
export async function start(page: Page, lang: 'en' | 'de' = 'en') {
  await page.goto('/')
  await page.getByRole('button', { name: lang === 'de' ? 'Deutsch' : 'English' }).click()
  await page
    .getByRole('button', {
      name: lang === 'de' ? 'Mit Beispielliste starten' : 'Start with example list',
    })
    .click()
  await expect(page.getByTestId('item-row').first()).toBeVisible()
}

// Selectors use roles and data-testid, never CSS classes (styling is Tailwind).
export const row = (page: Page, name: string) =>
  page
    .getByTestId('item-row')
    .filter({ has: page.getByTestId('item-name').getByText(name, { exact: true }) })

/** Tap target of an item row (toggles "needed"). */
export const toggle = (page: Page, name: string) => row(page, name).getByTestId('item-toggle')

/** Section headings of the current list view (Home or Shop). */
export const groupNames = (page: Page) =>
  page.locator('main').getByRole('heading', { level: 2 }).allTextContents()

export async function shopRows(page: Page) {
  return page.locator('main').getByTestId('item-name').allTextContents()
}

export async function noHorizontalOverflow(page: Page) {
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(width).toBeLessThanOrEqual(360)
}

/** Touch long-press via pointer events (what mobile browsers send). */
export async function longPress(page: Page, name: string) {
  const target = toggle(page, name)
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
