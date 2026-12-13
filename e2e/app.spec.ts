import { expect, test, type Page } from '@playwright/test'
import {
  groupNames,
  longPress,
  noHorizontalOverflow,
  row,
  shopRows,
  start,
  toggle,
} from './helpers'

const title = (page: Page) => page.getByRole('heading', { level: 1 })

test('first run in German offers the example list', async ({ page }) => {
  await start(page, 'de')
  await expect(title(page)).toHaveText('Zuhause')
  expect(await groupNames(page)).toEqual(['Kühlschrank', 'Tiefkühler', 'Vorratsschrank'])
  await noHorizontalOverflow(page)
})

test('first run with an empty list keeps the tags', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start with an empty list' }).click()
  await expect(page.getByTestId('item-row')).toHaveCount(0)
  expect(await groupNames(page)).toEqual(['Fridge', 'Freezer', 'Cupboard'])
})

test('home → shop → bought with undo', async ({ page }) => {
  await start(page)
  await toggle(page, 'Milk').click()
  await expect(toggle(page, 'Milk')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('shop-count')).toHaveText('1')

  await page.getByRole('button', { name: /Shop/ }).click()
  await expect(row(page, 'Milk').getByTestId('amount')).toHaveText('2×')
  await toggle(page, 'Milk').click()
  await expect(page.getByTestId('shop-empty')).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  expect(await shopRows(page)).toEqual(['Milk'])
  await noHorizontalOverflow(page)
})

test('shop is grouped in route order, untagged last', async ({ page }) => {
  await start(page)
  for (const name of ['Sugar cubes', 'Bread rolls', 'Milk']) {
    await toggle(page, name).click()
  }
  await page.getByRole('textbox', { name: 'Add item' }).fill('Mystery thing')
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Done' }).click()

  await page.getByRole('button', { name: /Shop/ }).click()
  expect(await groupNames(page)).toEqual(['Bakery', 'Breakfast & snacks', 'Chilled', 'Other'])
})

test('quick add parses amounts and offers the tag sheet for new items', async ({ page }) => {
  await start(page)
  const input = page.getByRole('textbox', { name: 'Add item' })

  await input.fill('3 Lem')
  const lemons = page.getByTestId('suggestions').getByRole('button', { name: /^Lemons/ })
  await expect(lemons).toContainText('3×')
  await lemons.click()
  await expect(page.getByTestId('toast')).toHaveText('Lemons (3×) added to the list')

  await input.fill('500 g Bulgur')
  await page.keyboard.press('Enter')
  const sheet = page.getByRole('dialog')
  await expect(sheet).toContainText('Where does “Bulgur” go?')
  await sheet.getByRole('button', { name: 'Pantry', exact: true }).click()
  await sheet.getByRole('button', { name: 'Done' }).click()

  await page.getByRole('button', { name: /Shop/ }).click()
  await expect(row(page, 'Bulgur').getByTestId('amount')).toHaveText('500 g')
  expect(await groupNames(page)).toContain('Pantry')
})

test('jump bar scrolls to a location and counts needed items', async ({ page }) => {
  await start(page)
  const bar = page.getByRole('navigation', { name: 'Jump to section' })
  await expect(bar.getByRole('button')).toHaveText(['Fridge', 'Freezer', 'Cupboard'])

  await toggle(page, 'Milk').click()
  await toggle(page, 'Butter').click()
  await expect(bar.getByRole('button', { name: /Fridge/ }).getByTestId('jump-count')).toHaveText(
    '2',
  )

  const cupboard = page.getByRole('heading', { level: 2, name: 'Cupboard' })
  await expect(cupboard).not.toBeInViewport()
  await bar.getByRole('button', { name: /Cupboard/ }).click()
  await expect(cupboard).toBeInViewport()
  // the section header lands just below the sticky input + jump bar, not under it
  const stickyBottom = await page
    .getByTestId('sticky-top')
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
  await expect(toggle(page, 'Butter')).toHaveAttribute('aria-pressed', 'false') // long press must not toggle

  await sheet.getByLabel('Name').fill('milk')
  await sheet.getByLabel('Name').press('Enter')
  await expect(sheet.getByRole('alert')).toHaveText('“Milk” already exists')
  await sheet.getByLabel('Name').fill('Salted butter')

  await sheet.getByRole('button', { name: 'More' }).click()
  await expect(sheet.getByRole('textbox', { name: 'Amount' })).toHaveValue('7')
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
  await toggle(page, 'Milk').click()
  await toggle(page, 'Bread').click()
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
  await toggle(page, 'Eggs').click()
  await page.getByRole('button', { name: 'Manage' }).click()
  await page.getByRole('button', { name: 'Deutsch' }).click()
  await expect(title(page)).toHaveText('Verwalten')
  await page.reload()
  await expect(title(page)).toHaveText('Zuhause')
  await expect(toggle(page, 'Eggs')).toHaveAttribute('aria-pressed', 'true')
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
  await expect(page.getByText(/^\d+ items, stored/)).toHaveText(/^3 items/)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByText(/^\d+ items, stored/)).toHaveText(new RegExp(`^${total} items`))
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

test('picking a search result closes the keyboard and shows the item (#4)', async ({ page }) => {
  await start(page)
  const input = page.getByRole('textbox', { name: 'Add item' })
  const zest = row(page, 'Grated lemon zest')
  await expect(zest).not.toBeInViewport()

  await input.fill('zest')
  await page
    .getByTestId('suggestions')
    .getByRole('button', { name: /^Grated lemon zest/ })
    .click()
  await expect(input).not.toBeFocused()
  await expect(page.getByTestId('toast')).toBeInViewport()
  await expect(toggle(page, 'Grated lemon zest')).toHaveAttribute('aria-pressed', 'true')
  await expect(zest).toBeInViewport({ ratio: 1 })
  // fully visible between the sticky search bar and the toast
  const stickyBottom = await page
    .getByTestId('sticky-top')
    .evaluate((el) => el.getBoundingClientRect().bottom)
  const toastTop = (await page.locator('[data-toast]').boundingBox())!.y
  const box = (await zest.boundingBox())!
  expect(box.y).toBeGreaterThanOrEqual(stickyBottom - 1)
  expect(box.y + box.height).toBeLessThanOrEqual(toastTop + 1)
})

test('a new item is shown once its location is picked', async ({ page }) => {
  await start(page)
  await page.getByRole('textbox', { name: 'Add item' }).fill('Mystery thing')
  await page.keyboard.press('Enter')
  const sheet = page.getByRole('dialog')
  await sheet.getByRole('button', { name: 'Cupboard', exact: true }).click()
  await sheet.getByRole('button', { name: 'Done' }).click()
  await expect(row(page, 'Mystery thing')).toBeInViewport({ ratio: 1 })
})

test('settings and section header stay visible while scrolling (#7)', async ({ page }) => {
  await start(page)
  // scroll to the end of the list: deep inside the Cupboard section
  await row(page, 'Grated lemon zest').scrollIntoViewIfNeeded()
  await expect(row(page, 'Grated lemon zest')).toBeInViewport()
  await expect(page.getByRole('button', { name: 'Manage' })).toBeInViewport()

  // Cupboard's header is pinned right below the sticky bar
  const stickyBottom = await page
    .getByTestId('sticky-top')
    .evaluate((el) => el.getBoundingClientRect().bottom)
  const header = page.getByRole('heading', { level: 2, name: 'Cupboard' })
  await expect(header).toBeInViewport()
  const top = await header.evaluate((el) => el.closest('header')!.getBoundingClientRect().top)
  expect(Math.abs(top - stickyBottom)).toBeLessThanOrEqual(1)
  // and the other headers are scrolled away
  await expect(page.getByRole('heading', { level: 2, name: 'Fridge' })).not.toBeInViewport()
  await noHorizontalOverflow(page)
})

test('"+" on a section header adds a new item there (#7)', async ({ page }) => {
  await start(page)
  const input = page.getByRole('textbox', { name: 'Add item' })
  await page.getByRole('button', { name: 'Add item to Freezer' }).click()
  await expect(input).toBeFocused()
  await expect(input).toHaveAttribute('placeholder', 'Freezer: add…')

  await input.fill('Mystery thing')
  await expect(
    page
      .getByTestId('suggestions')
      .getByRole('button', { name: '+ Add “Mystery thing” (Freezer)' }),
  ).toBeVisible()
  await page.keyboard.press('Enter')
  const sheet = page.getByRole('dialog')
  await expect(sheet.getByRole('button', { name: 'Freezer', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await sheet.getByRole('button', { name: 'Done' }).click()
  const freezer = page.locator('section', {
    has: page.getByRole('heading', { level: 2, name: 'Freezer' }),
  })
  await expect(freezer.getByTestId('item-name').getByText('Mystery thing')).toBeVisible()
  await expect(input).toHaveAttribute('placeholder', 'Add item…')
})

test('"+" without typing anything leaves no target behind', async ({ page }) => {
  await start(page)
  const input = page.getByRole('textbox', { name: 'Add item' })
  await page.getByRole('button', { name: 'Add item to Fridge' }).click()
  await input.blur()
  await expect(input).toHaveAttribute('placeholder', 'Add item…')
})
