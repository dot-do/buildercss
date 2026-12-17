import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../cli/index.mjs', import.meta.url))
const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')

function render(args, input = '', success = true) {
  const result = spawnSync(process.execPath, [cli, 'render', ...args], { input, encoding: 'utf8', timeout: 15_000 })
  if (result.error) throw result.error
  assert.equal(result.status === 0, success, args.join(' ') + ' ' + result.stderr)
  if (!success) assert.ok(result.stderr.trim(), 'Expected a diagnostic')
  return result.stdout
}

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'buildercss-'))
  t.after(() => rmSync(dir, { force: true, recursive: true }))
  const src = join(dir, 'book')
  const out = join(dir, 'public')
  mkdirSync(join(src, 'notes'), { recursive: true })
  writeFileSync(join(src, 'notes', 'start.md'), '# Start here\n\n[Walk](../river.md#crossing)\n')
  writeFileSync(join(src, 'river.md'), '# River\n\n![Water](water.png)\n\n## Crossing\n')
  writeFileSync(join(src, 'water.png'), pixel)
  writeFileSync(join(src, 'unused.png'), pixel)
  writeFileSync(join(src, '.draft.md'), '# Private draft')
  writeFileSync(join(src, 'secret.txt'), 'Private notes')
  return { src, out }
}

test('stdin produces a standalone page from headingless text and escapes raw HTML', () => {
  const html = render(['-', '--template', 'studio', '--theme', 'clay', '--mode', 'dark'],
    'A **quiet** morning.\n\n<script>alert(123)</script>')
  assert.match(html, /^<!doctype html>/i)
  assert.match(html, /<style\b[^>]*>[\s\S]*--paper:/)
  assert.doesNotMatch(html, /<link[^>]+rel="stylesheet"/)
  assert.match(html, /<html\b[^>]*data-template="studio"/)
  assert.match(html, /<html\b[^>]*data-theme="clay"/)
  assert.match(html, /<html\b[^>]*data-mode="dark"/)
  assert.match(html, /<strong>quiet<\/strong>/)
  assert.match(html, /&lt;script&gt;alert\(123\)&lt;\/script&gt;/)
  assert.doesNotMatch(html, /<script>alert\(123\)/)
})

test('one Markdown file renders to stdout or to a slide deck on disk', t => {
  const { src, out } = fixture(t)
  const input = join(src, 'river.md')
  assert.match(render([input]), /<h1[^>]*>River<\/h1>/)
  render([input, '--slides', '-o', out + '.html'])
  const html = readFileSync(out + '.html', 'utf8')
  assert.match(html, /<body\b[^>]*data-page="slides"/)
  assert.match(html, /<section\b[^>]*>.*River.*<section\b[^>]*>.*Crossing/s)
})

test('directory export preserves the tree, links, fragments and referenced images', t => {
  const { src, out } = fixture(t)
  render([src, '--out', out])
  const read = file => readFileSync(join(out, file), 'utf8')
  assert.match(read('index.html'), /notes\/start\.html/)
  assert.match(read('notes/start.html'), /href="\.\.\/river\.html#crossing"/)
  assert.match(read('river.html'), /id="crossing"/)
  assert.deepEqual(readFileSync(join(out, 'water.png')), pixel)
  for (const file of ['unused.png', 'secret.txt', '.draft.html', 'river.md']) {
    assert.equal(existsSync(join(out, file)), false, file)
  }
})

test('publish sends only the selected slide deck and its referenced image to Wrangler', t => {
  const { src, out } = fixture(t)
  mkdirSync(out)
  symlinkSync(process.execPath, join(out, 'node'))
  writeFileSync(join(out, 'wrangler'), `#!/usr/bin/env node
    const fs = require('node:fs')
    const assert = require('node:assert/strict')
    assert.ok(process.argv.includes('--temporary'))
    assert.deepEqual(fs.readdirSync('public').sort(), ['index.html', 'water.png'])
    assert.ok(fs.readFileSync('public/index.html', 'utf8').includes('<body data-page="slides">'))
    console.log('Claim URL: https://example.test/claim?claimToken=private')
    console.log('  https://buildercss-preview.demo.workers.dev')
  `, { mode: 0o700 })
  const result = spawnSync(process.execPath, [cli, 'publish', join(src, 'river.md'), '--slides'], {
    encoding: 'utf8', env: { PATH: out }, timeout: 15_000
  })
  assert.equal(result.status, 0, result.stderr)
  assert.equal(result.stdout, 'https://buildercss-preview.demo.workers.dev\n')
  assert.match(result.stderr, /claimToken=private/)
})

test('bad options and unsafe directory destinations fail without clobbering files', t => {
  const { src, out } = fixture(t)
  mkdirSync(out)
  const existing = join(out, 'index.html')
  writeFileSync(existing, 'Keep this')
  for (const args of [[src], [src, '--out', out], [join(src, 'missing.md')], ['-', '--template', 'invalid']]) {
    render(args, '# Example', false)
  }
  assert.equal(readFileSync(existing, 'utf8'), 'Keep this')
  assert.equal(existsSync(join(out, 'river.html')), false)
})

async function serve(t, ...args) {
  const child = spawn(process.execPath, [cli, ...args, '--port', '0'], { timeout: 20_000 })
  const closed = once(child, 'close')
  t.after(async () => { child.kill(); await closed })
  let stderr = ''
  child.stderr.on('data', chunk => { stderr += chunk })
  const lines = createInterface({ input: child.stdout })
  const { value: url } = await lines[Symbol.asyncIterator]().next()
  assert.match(url ?? '', /^http:\/\/127\.0\.0\.1:\d+\/$/, stderr)
  return path => fetch(new URL(path, url))
}

test('directory preview reflects edits and excludes hidden files, links and unrelated text', async t => {
  const { src } = fixture(t)
  writeFileSync(join(src, '..', 'outside.md'), '# Outside')
  symlinkSync(join(src, '..', 'outside.md'), join(src, 'alias.md'))
  const get = await serve(t, 'serve', src)
  assert.match(await (await get('')).text(), /notes\/start\.html/)
  assert.deepEqual(Buffer.from(await (await get('water.png')).arrayBuffer()), pixel)
  assert.match(await (await get('river.md')).text(), /<h1[^>]*>River<\/h1>/)
  assert.match(await (await get('river.html')).text(), /<h1[^>]*>River<\/h1>/)
  writeFileSync(join(src, 'river.md'), '# A new river')
  assert.match(await (await get('river.html')).text(), /<h1[^>]*>A new river<\/h1>/)
  for (const file of ['.draft.html', 'alias.html', 'secret.txt']) {
    assert.ok([403, 404].includes((await get(file)).status), file)
  }
})

test('the default single-file preview does not serve sibling pages', async t => {
  const { src } = fixture(t)
  writeFileSync(join(src, 'sibling.md'), '# Other page')
  const get = await serve(t, join(src, 'river.md'), '--theme', 'blueprint')
  assert.match(await (await get('')).text(), /<html\b[^>]*data-theme="blueprint"/)
  assert.deepEqual(Buffer.from(await (await get('water.png')).arrayBuffer()), pixel)
  for (const file of ['sibling.html', 'notes/start.html', 'unused.png']) {
    assert.ok([403, 404].includes((await get(file)).status), file)
  }
})
