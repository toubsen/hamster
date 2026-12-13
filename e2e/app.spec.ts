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
  expect(await groupNames(page)).toEqual([
    'Anrichte',
    'Kühlschrank',
    'Tiefkühler',
    'Vorratsschrank',
    'Getränkelager',
    'Vorratskeller',
  ])
  await noHorizontalOverflow(page)
})

test('first run with an empty list keeps the tags', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start with an empty list' }).click()
  await expect(page.getByTestId('item-row')).toHaveCount(0)
  expect(await groupNames(page)).toEqual([
    'Counter',
    'Fridge',
    'Freezer',
    'Cupboard',
    'Drinks storage',
    'Cellar',
  ])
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
  await expect(bar.getByRole('button')).toHaveText([
    'Counter',
    'Fridge',
    'Freezer',
    'Cupboard',
    'Drinks storage',
    'Cellar',
  ])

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
  // move Chilled (4th in the route) up until it is first
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Move Chilled up' }).click()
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
  // the reload keeps the screen; Back still returns to Home
  await expect(title(page)).toHaveText('Verwalten')
  await page.goBack()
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

test('jump bar marks the current section; settings stay reachable (#7)', async ({ page }) => {
  await start(page)
  const bar = page.getByRole('navigation', { name: 'Jump to section' })
  const chip = (name: string) => bar.getByRole('button', { name: new RegExp(name) })
  await expect(chip('Counter')).toHaveAttribute('aria-current', 'true')
  await expect(chip('Cupboard')).toHaveAttribute('aria-current', 'false')

  await chip('Cupboard').click()
  await expect(chip('Cupboard')).toHaveAttribute('aria-current', 'true')
  await expect(chip('Cupboard')).toBeInViewport({ ratio: 1 })
  await expect(chip('Counter')).toHaveAttribute('aria-current', 'false')
  await expect(page.getByRole('button', { name: 'Manage' })).toBeInViewport()

  // the very end of the list: the last section (Cellar)
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect(chip('Cellar')).toHaveAttribute('aria-current', 'true')
  await expect(chip('Cellar')).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('button', { name: 'Manage' })).toBeInViewport()

  await page.evaluate(() => window.scrollTo(0, 0))
  await expect(chip('Counter')).toHaveAttribute('aria-current', 'true')
  await noHorizontalOverflow(page)
})

test('Home can be grouped by department; the choice survives a reload (#8)', async ({ page }) => {
  await start(page)
  const groupBy = page.getByRole('group', { name: 'Group by' })
  await expect(groupBy.getByRole('button', { name: 'Location' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(await groupNames(page)).toEqual([
    'Counter',
    'Fridge',
    'Freezer',
    'Cupboard',
    'Drinks storage',
    'Cellar',
  ])
  // items are A–Z inside a group
  const freezer = page.locator('section', {
    has: page.getByRole('heading', { level: 2, name: 'Freezer' }),
  })
  await expect(freezer.getByTestId('item-name')).toHaveText([
    'Fish fingers',
    'Frozen pizza',
    'Ice cream',
  ])

  await groupBy.getByRole('button', { name: 'Department' }).click()
  const departments = await groupNames(page)
  expect(departments.slice(0, 3)).toEqual(['Bakery', 'Fruit & veg', 'Breakfast & snacks'])
  const bar = page.getByRole('navigation', { name: 'Jump to section' })
  await expect(bar.getByRole('button').first()).toHaveText('Bakery')
  await noHorizontalOverflow(page)

  await page.reload()
  await expect(groupBy.getByRole('button', { name: 'Department' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(await groupNames(page)).toEqual(departments)
})

test('long Home sections are split into sub-groups, configurable in Manage (#8)', async ({
  page,
}) => {
  await start(page)
  const section = (name: string) =>
    page.locator('section', { has: page.getByRole('heading', { level: 2, name }) })
  const subheaders = (name: string) =>
    section(name).getByRole('heading', { level: 3 }).allTextContents()

  // default: by the other tag set (departments under locations); short Freezer stays flat
  expect(await subheaders('Fridge')).toEqual(['Fruit & veg', 'Chilled'])
  expect(await subheaders('Freezer')).toEqual([])
  expect(await subheaders('Cupboard')).toEqual([
    'Bakery',
    'Fruit & veg',
    'Breakfast & snacks',
    'Pantry',
    'Other',
  ])

  await page.getByRole('button', { name: 'Manage' }).click()
  await page.getByRole('button', { name: 'A–Z' }).click()
  await page.getByRole('button', { name: 'Back' }).click()
  expect((await subheaders('Fridge')).slice(0, 2)).toEqual(['A', 'B'])
  await noHorizontalOverflow(page)

  await page.getByRole('button', { name: 'Manage' }).click()
  await expect(page.getByRole('button', { name: 'A–Z' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Off' }).click()
  await page.getByRole('button', { name: 'Back' }).click()
  expect(await subheaders('Fridge')).toEqual([])

  await page.reload()
  expect(await subheaders('Fridge')).toEqual([])
})

test('the Back button closes sheets and screens instead of leaving the app (#15)', async ({
  page,
}) => {
  await start(page)
  // entries the app pushed below the current one (0 = Back leaves the app)
  const depth = () => page.evaluate(() => (history.state as { depth: number }).depth)

  // Manage, then Back
  await page.getByRole('button', { name: 'Manage' }).click()
  await expect(title(page)).toHaveText('Manage')
  await page.goBack()
  await expect(title(page)).toHaveText('At home')

  // Shop tab, edit sheet on top, then Back twice
  await page.getByRole('button', { name: /Shop/ }).click()
  await expect(title(page)).toHaveText('Shopping')
  await page.getByRole('button', { name: /Home/ }).click()
  await row(page, 'Milk').getByRole('button', { name: 'Edit Milk' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(title(page)).toHaveText('At home')

  // closing from the UI steps back too, so Back does not reopen anything
  await page.getByRole('button', { name: 'Manage' }).click()
  await page.getByRole('button', { name: 'Back' }).click()
  await expect(title(page)).toHaveText('At home')
  await row(page, 'Milk').getByRole('button', { name: 'Edit Milk' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Done' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await depth()).toBe(0)
})

test('Back from the Shop tab returns to Home', async ({ page }) => {
  await start(page)
  await page.getByRole('button', { name: /Shop/ }).click()
  await expect(title(page)).toHaveText('Shopping')
  await page.goBack()
  await expect(title(page)).toHaveText('At home')
})

test('sheets stay above an open keyboard; Done is reachable (#14)', async ({ page }) => {
  // Playwright has no on-screen keyboard: fake the visual viewport shrinking like one.
  await page.addInitScript(() => {
    const vv = new EventTarget() as EventTarget & { height: number; offsetTop: number }
    vv.height = window.innerHeight
    vv.offsetTop = 0
    Object.defineProperty(window, 'visualViewport', { value: vv, configurable: true })
    ;(window as unknown as { openKeyboard: (h: number) => void }).openKeyboard = (h) => {
      vv.height = window.innerHeight - h
      vv.dispatchEvent(new Event('resize'))
    }
  })
  await start(page)
  await row(page, 'Milk').getByRole('button', { name: 'Edit Milk' }).click()
  const sheet = page.getByRole('dialog')
  await sheet.getByLabel('Name').focus()
  await page.evaluate(() =>
    (window as unknown as { openKeyboard: (h: number) => void }).openKeyboard(340),
  )

  const visibleBottom = 780 - 340
  const done = sheet.getByRole('button', { name: 'Done' })
  // (retried: the sheet may still be sliding in)
  await expect(async () => {
    const box = (await done.boundingBox())!
    expect(box.y + box.height).toBeLessThanOrEqual(visibleBottom)
    const sheetBox = (await sheet.boundingBox())!
    expect(sheetBox.y + sheetBox.height).toBeLessThanOrEqual(visibleBottom + 1)
  }).toPass()
  await sheet.getByLabel('Name').fill('Oat milk')
  await done.click()
  await expect(sheet).toHaveCount(0)
  await expect(row(page, 'Oat milk')).toBeVisible()
})

test('delete all data needs the typed word and returns to the welcome screen (#3)', async ({
  page,
}) => {
  await start(page)
  // a non-default grouping is reset as well
  await page
    .getByRole('group', { name: 'Group by' })
    .getByRole('button', { name: 'Department' })
    .click()

  await page.getByRole('button', { name: 'Manage' }).click()
  await page.getByRole('button', { name: 'Delete all data…' }).click()
  const dialog = page.getByRole('dialog', { name: 'Delete all data?' })
  await expect(dialog).toBeVisible()
  await noHorizontalOverflow(page)

  // Back closes the sheet, nothing is deleted
  await page.goBack()
  await expect(dialog).toBeHidden()
  await expect(title(page)).toHaveText('Manage')

  await page.getByRole('button', { name: 'Delete all data…' }).click()
  const confirm = dialog.getByRole('button', { name: 'Delete everything' })
  await expect(confirm).toBeDisabled()
  const input = dialog.getByRole('textbox', { name: 'Type DELETE to confirm' })
  await input.fill('delet')
  await expect(confirm).toBeDisabled()
  await input.fill('delete')
  await expect(confirm).toBeEnabled()
  await confirm.click()

  await expect(page.getByRole('heading', { name: 'Welcome to Hamster' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Welcome to Hamster' })).toBeVisible()
  await page.getByRole('button', { name: 'Start with example list' }).click()
  await expect(page.getByTestId('item-row').first()).toBeVisible()
  await expect(
    page.getByRole('group', { name: 'Group by' }).getByRole('button', { name: 'Location' }),
  ).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => history.state?.depth ?? 0)).toBe(0)
})

test('Clear takes everything off the list, with undo (#16)', async ({ page }) => {
  await start(page)
  const clear = page.getByRole('button', { name: 'Clear list' })
  await expect(clear).toBeHidden()
  for (const name of ['Milk', 'Butter', 'Ice cream']) await toggle(page, name).click()
  await expect(page.getByText('3 on the list')).toBeVisible()
  await noHorizontalOverflow(page)

  await clear.click()
  await expect(page.getByText('Nothing on the list')).toBeVisible()
  await expect(toggle(page, 'Milk')).toHaveAttribute('aria-pressed', 'false')
  await expect(clear).toBeHidden()

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByText('3 on the list')).toBeVisible()
  await expect(toggle(page, 'Ice cream')).toHaveAttribute('aria-pressed', 'true')

  await clear.click()
  await page.getByRole('button', { name: 'Shop' }).click()
  await expect(page.getByTestId('shop-empty')).toBeVisible()
})
