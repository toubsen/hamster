import { expect, test } from '@playwright/test'
import { groupNames, longPress, noHorizontalOverflow, row, shopRows, start } from './helpers'

test('first run in German offers the example list', async ({ page }) => {
  await start(page, 'de')
  await expect(page.locator('.topbar h1')).toHaveText('Zuhause')
  expect(await groupNames(page)).toEqual(['Kühlschrank', 'Tiefkühler', 'Vorratsschrank'])
  await noHorizontalOverflow(page)
})

test('first run with an empty list keeps the tags', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start with an empty list' }).click()
  await expect(page.locator('.row')).toHaveCount(0)
  expect(await groupNames(page)).toEqual(['Fridge', 'Freezer', 'Cupboard'])
})

test('home → shop → bought with undo', async ({ page }) => {
  await start(page)
  await row(page, 'Milk').locator('.row-main').click()
  await expect(row(page, 'Milk')).toHaveClass(/row-needed/)
  await expect(page.locator('.tab-count')).toHaveText('1')

  await page.getByRole('button', { name: /Shop/ }).click()
  await expect(row(page, 'Milk').locator('.amount')).toHaveText('2×')
  await row(page, 'Milk').locator('.row-main').click()
  await expect(page.locator('.empty-view')).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  expect(await shopRows(page)).toEqual(['Milk'])
  await noHorizontalOverflow(page)
})

test('shop is grouped in route order, untagged last', async ({ page }) => {
  await start(page)
  for (const name of ['Sugar cubes', 'Bread rolls', 'Milk']) {
    await row(page, name).locator('.row-main').click()
  }
  await page.locator('input[aria-label="Add item"]').fill('Mystery thing')
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Done' }).click()

  await page.getByRole('button', { name: /Shop/ }).click()
  expect(await groupNames(page)).toEqual(['Bakery', 'Breakfast & snacks', 'Chilled', 'Other'])
})

test('quick add parses amounts and offers the tag sheet for new items', async ({ page }) => {
  await start(page)
  const input = page.locator('input[aria-label="Add item"]')

  await input.fill('3 Lem')
  const lemons = page.locator('.suggestions button', { hasText: /^Lemons/ })
  await expect(lemons).toContainText('3×')
  await lemons.click()
  await expect(page.locator('.toast-msg')).toHaveText('Lemons (3×) added to the list')

  await input.fill('500 g Bulgur')
  await page.keyboard.press('Enter')
  const sheet = page.getByRole('dialog')
  await expect(sheet).toContainText('Where does “Bulgur” go?')
  await sheet.locator('.chip', { hasText: 'Pantry' }).click()
  await sheet.getByRole('button', { name: 'Done' }).click()

  await page.getByRole('button', { name: /Shop/ }).click()
  await expect(row(page, 'Bulgur').locator('.amount')).toHaveText('500 g')
  expect(await groupNames(page)).toContain('Pantry')
})

test('jump bar scrolls to a location and counts needed items', async ({ page }) => {
  await start(page)
  const bar = page.getByRole('navigation', { name: 'Jump to section' })
  await expect(bar.locator('.chip')).toHaveText(['Fridge', 'Freezer', 'Cupboard'])

  await row(page, 'Milk').locator('.row-main').click()
  await row(page, 'Butter').locator('.row-main').click()
  await expect(bar.locator('.chip', { hasText: 'Fridge' }).locator('.jump-count')).toHaveText('2')

  const cupboard = page.locator('.group-head', { hasText: 'Cupboard' })
  await expect(cupboard).not.toBeInViewport()
  await bar.locator('.chip', { hasText: 'Cupboard' }).click()
  await expect(cupboard).toBeInViewport()
  // the section header lands just below the sticky input + jump bar, not under it
  const stickyBottom = await page
    .locator('.sticky-top')
    .evaluate((el) => el.getBoundingClientRect().bottom)
  const headerTop = await cupboard.evaluate((el) => el.getBoundingClientRect().top)
  expect(headerTop).toBeGreaterThanOrEqual(stickyBottom - 1)
  await noHorizontalOverflow(page)
})

test('edit item: long-press, rename clash, amount, delete with undo', async ({ page }) => {
  await start(page)
  await longPress(page, 'Butter')
  const sheet = page.getByRole('dialog')
  await expect(sheet).toBeVisible()
  await expect(row(page, 'Butter')).not.toHaveClass(/row-needed/) // long press must not toggle

  await sheet.getByLabel('Name').fill('milk')
  await sheet.getByLabel('Name').press('Enter')
  await expect(sheet.locator('.error')).toHaveText('“Milk” already exists')
  await sheet.getByLabel('Name').fill('Salted butter')

  await sheet.getByRole('button', { name: 'More' }).click()
  await expect(sheet.locator('.qty-input')).toHaveValue('7')
  await sheet.getByRole('button', { name: 'Done' }).last().click()
  await expect(row(page, 'Salted butter')).toBeVisible()

  await row(page, 'Salted butter').getByRole('button', { name: 'Edit Salted butter' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click()
  await expect(row(page, 'Salted butter')).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(row(page, 'Salted butter')).toBeVisible()
})

test('manage: reordering departments changes the shop route', async ({ page }) => {
  await start(page)
  await row(page, 'Milk').locator('.row-main').click()
  await row(page, 'Bread').locator('.row-main').click()
  await page.getByRole('button', { name: 'Manage' }).click()
  await noHorizontalOverflow(page)
  // move Chilled up until it is first
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Move Chilled up' }).click()
  await page.getByRole('button', { name: 'Back' }).click()
  await page.getByRole('button', { name: /Shop/ }).click()
  expect(await groupNames(page)).toEqual(['Chilled', 'Bakery'])
})

test('language choice and data survive a reload', async ({ page }) => {
  await start(page)
  await row(page, 'Eggs').locator('.row-main').click()
  await page.getByRole('button', { name: 'Manage' }).click()
  await page.locator('.chip', { hasText: 'Deutsch' }).click()
  await expect(page.locator('.topbar h1')).toHaveText('Verwalten')
  await page.reload()
  await expect(page.locator('.topbar h1')).toHaveText('Zuhause')
  await expect(row(page, 'Eggs')).toHaveClass(/row-needed/)
})

test('export and import round-trip, import can be undone', async ({ page }, testInfo) => {
  await start(page)
  await page.getByRole('button', { name: 'Manage' }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Export JSON' }).click(),
  ])
  const file = testInfo.outputPath('backup.json')
  await download.saveAs(file)
  const fs = await import('node:fs/promises')
  const backup = JSON.parse(await fs.readFile(file, 'utf8'))
  expect(backup.format).toBe('hamster-backup')
  const total = backup.items.length

  backup.items = backup.items.slice(0, 3)
  const small = testInfo.outputPath('small.json')
  await fs.writeFile(small, JSON.stringify(backup))
  await page.locator('input[type=file]').setInputFiles(small)
  await expect(page.locator('.data-actions').locator('..')).toContainText('3 items')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.locator('.data-actions').locator('..')).toContainText(`${total} items`)
})

test('works offline after the first visit', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'service worker offline emulation is reliable in Chromium')
  await start(page)
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.reload() // now controlled by the service worker
  await context.setOffline(true)
  await page.reload()
  await expect(row(page, 'Milk')).toBeVisible()
})
