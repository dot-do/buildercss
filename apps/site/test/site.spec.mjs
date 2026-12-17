import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import { loadSite } from '../src/content.mjs'

const families = ['studio', 'technical', 'callboard', 'fenceline', 'editorial']
const { pages } = loadSite(fileURLToPath(new URL('../content/', import.meta.url)))
const mainHTML = page => page.getByRole('main').evaluate(main => main.outerHTML)

for (const width of [1280, 320]) {
  test(`all five templates preserve the document and fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const { url: path } of pages) {
      await page.goto(path)
      await expect(page.getByRole('group', { name: 'BuilderCSS preview' })).toBeInViewport({ ratio: 1 })
      const original = await mainHTML(page)
      for (const family of families) {
        await page.getByLabel('Template').selectOption(family)
        await expect(page.locator('html')).toHaveAttribute('data-template', family)
        const overflow = await page.evaluate(async () => {
          await document.fonts.ready
          return document.documentElement.scrollWidth - innerWidth
        })
        expect(overflow, family + ' ' + path).toBeLessThanOrEqual(0)
        expect(await mainHTML(page), family + ' ' + path).toBe(original)
      }
    }
  })
}

test('appearance survives navigation and reload, and a shared URL takes precedence', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('Template').selectOption('studio')
  await page.getByLabel('Theme').selectOption('clay')
  await page.getByLabel('Mode').selectOption('dark')
  await page.getByRole('navigation', { name: 'Main' }).getByText('Journal').click()
  await expect(page).toHaveURL(url => url.pathname === '/blog/' &&
    url.searchParams.get('template') === 'studio' && url.searchParams.get('theme') === 'clay' &&
    url.searchParams.get('mode') === 'dark')
  await page.goto('/directory/')
  await page.reload()
  await expect(page.getByLabel('Template')).toHaveValue('studio')
  await expect(page.getByLabel('Theme')).toHaveValue('clay')
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  await page.goto('/blog/?template=technical&theme=blueprint&mode=light')
  await expect(page.getByLabel('Template')).toHaveValue('technical')
  await expect(page.getByLabel('Theme')).toHaveValue('blueprint')
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
})

test('source dialog compares the original file to the rendered main element', async ({ page }) => {
  await page.goto('/blog/first-boat/')
  const original = await mainHTML(page)
  const markdown = readFileSync(new URL('../content/blog/first-boat.md', import.meta.url), 'utf8')
  await page.getByRole('button', { name: 'View page source' }).click()
  const dialog = page.getByRole('dialog')
  const source = dialog.locator('code')
  await expect.poll(() => source.textContent()).toBe(markdown)
  await dialog.getByRole('button', { name: 'HTML' }).click()
  expect(await source.textContent()).toBe(original)
  await dialog.getByRole('button', { name: 'Markdown' }).click()
  expect(await source.textContent()).toBe(markdown)
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(dialog).toBeHidden()
})

test('directory combines search with difficulty and keeps filters while switching', async ({ page }) => {
  await page.goto('/directory/')
  const cards = page.getByRole('article')
  await expect(cards).toHaveCount(6)
  await page.getByRole('searchbox').fill('Engadin')
  await page.getByLabel('Difficulty').selectOption('Moderate')
  await page.getByLabel('Template').selectOption('studio')
  await expect(cards).toHaveCount(1)
  await expect(cards.getByRole('heading')).toHaveText('The larch forest')
  await page.getByLabel('Difficulty').selectOption('Easy')
  await expect(cards).toHaveCount(0)
  await expect(page.getByRole('status')).toHaveText('No matching walks')
  await page.getByLabel('Difficulty').selectOption('')
  await cards.getByRole('heading').getByRole('link').click()
  await expect(page).toHaveURL(url => url.pathname === '/directory/forest/')
})

test('docs contents jump to the heading and the chapter list opens the correct document', async ({ page }) => {
  await page.goto('/docs/')
  await page.getByRole('navigation', { name: 'On this page' }).getByText('Make a first edit').click()
  await expect(page.locator('h2:target')).toBeInViewport()
  await page.getByLabel('Template').selectOption('fenceline')
  await expect(page).toHaveURL(/#make-a-first-edit$/)
  const chapters = page.getByRole('navigation', { name: 'Field guide' })
  await chapters.getByText('Writing in Markdown').click()
  await expect(page.locator('h1')).toHaveText('Writing in Markdown')
  await expect(chapters.locator('[aria-current]')).toHaveText('Writing in Markdown')
})

test('slide buttons, keys and deep links agree on the active slide', async ({ page }) => {
  await page.goto('/slides/')
  const previous = page.getByRole('button', { name: 'Previous slide' })
  const next = page.getByRole('button', { name: 'Next slide' })
  const current = page.locator('main > section:visible')
  await expect(previous).toBeDisabled()
  await next.click()
  await expect(current.getByRole('heading')).toHaveText('Along the shore')
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/#the-larch-forest$/)
  await page.reload()
  await expect(current.getByRole('heading')).toHaveText('The larch forest')
  await previous.click()
  await expect(current.getByRole('heading')).toHaveText('Along the shore')
  await page.keyboard.press('End')
  await expect(next).toBeDisabled()
  await page.keyboard.press('Home')
  await expect(previous).toBeDisabled()
})
