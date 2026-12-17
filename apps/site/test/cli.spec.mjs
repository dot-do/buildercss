import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { expect, test } from '@playwright/test'
import { renderer } from '../../../package/cli/render.mjs'

function standalone(page, info, settings, source) {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  const file = info.outputPath('guide.html')
  writeFileSync(file, renderer(settings)(source, 'guide.md'))
  return { url: pathToFileURL(file), errors }
}

test('standalone HTML loads a local image and switches appearance from disk', async ({ page }, info) => {
  const { url, errors } = standalone(page, info, { template: 'studio' }, '# Guide\n\n![River](river.png)')
  writeFileSync(info.outputPath('river.png'), Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64'))
  await page.goto(url.href + '?mode=dark')
  expect(errors).toEqual([])
  await expect(page.getByRole('img', { name: 'River' })).toHaveJSProperty('naturalWidth', 1)
  await expect(page.getByLabel('Mode')).toHaveValue('dark')
  await expect(page.getByLabel('Template')).toHaveValue('studio')
  await page.getByLabel('Template').selectOption('technical')
  await page.getByLabel('Theme').selectOption('clay')
  await expect(page.locator('html')).toHaveAttribute('data-template', 'technical')
  expect(errors).toEqual([])
  await expect(page).toHaveURL(url => url.searchParams.get('template') === 'technical' &&
    url.searchParams.get('theme') === 'clay' && url.searchParams.get('mode') === 'dark')
})

test('standalone slides open at a deep link and keep their position on mobile', async ({ page }, info) => {
  const { url, errors } = standalone(page, info, { slides: true }, '# Guide\n\n## River\n\n## High ridge')
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto(url.href + '?theme=clay#river')
  const current = page.locator('main > section:visible')
  expect(errors).toEqual([])
  await expect(current.getByRole('heading')).toHaveText('River')
  await expect(page.getByRole('group', { name: 'BuilderCSS preview' })).toBeInViewport({ ratio: 1 })
  await page.getByRole('button', { name: 'Next slide' }).click()
  await expect(page).toHaveURL(/\?theme=clay#high-ridge$/)
  await page.reload()
  await expect(current.getByRole('heading')).toHaveText('High ridge')
  await expect(page.getByLabel('Theme')).toHaveValue('clay')
  expect(errors).toEqual([])
})
