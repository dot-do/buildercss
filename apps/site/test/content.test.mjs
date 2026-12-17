import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { parse } from 'parse5'
import { root } from '../src/build.mjs'
import { loadSite, parsePage, renderMain } from '../src/content.mjs'

const site = loadSite(join(root, 'content'))
const dist = join(root, 'dist')
const read = path => readFileSync(join(dist, path), 'utf8')
const documents = new Map(site.pages.map(page => [page.url, parse(read(page.url + 'index.html'))]))
const attr = (node, name) => node.attrs?.find(a => a.name === name)?.value
const text = node => node.value ?? node.childNodes.map(text).join('')
function all(node, tag) {
  return (node.childNodes ?? []).flatMap(child => [
    ...(child.tagName && (!tag || child.tagName === tag) ? [child] : []),
    ...all(child, tag)
  ])
}
const main = url => all(documents.get(url), 'main')[0]

test('all families share one document and one original Markdown file per route', () => {
  const files = readdirSync(dist, { recursive: true }).filter(f => f.endsWith('.html'))
  assert.equal(files.length, site.pages.length)
  const families = ['editorial', 'studio', 'technical', 'callboard', 'fenceline']
  for (const { url, file, title } of site.pages) {
    const doc = documents.get(url)
    const picker = all(doc, 'select').find(s => attr(s, 'name') === 'template')
    assert.deepEqual(all(picker, 'option').map(o => attr(o, 'value')), families, file)
    assert.equal(all(doc, 'main').length, 1, file)
    assert.deepEqual(all(main(url), 'h1').map(text), [title], file)
    for (const node of [main(url), ...all(main(url))]) {
      for (const key of ['class', 'style', 'data-template', 'data-theme', 'data-layout']) {
        assert.equal(attr(node, key), undefined, file + ' has a styling hook on ' + node.tagName)
      }
    }
    const download = all(doc, 'a').find(a => attr(a, 'download') !== undefined)
    assert.equal(attr(download, 'href'), '/content/' + file)
    assert.equal(read('content/' + file), readFileSync(join(root, 'content', file), 'utf8'))
  }
  const sheet = read('css/builder.css')
  for (const family of families) {
    const path = 'families/' + family + '.css'
    assert.ok(sheet.includes(path), 'Missing import for ' + path)
    assert.ok(read('css/' + path).includes('data-template="' + family + '"'), 'Missing scope for ' + family)
  }
})

test('links, assets and fragments resolve, including the documentation outline', () => {
  for (const [url, doc] of documents) {
    const ids = all(doc).map(n => attr(n, 'id')).filter(Boolean)
    assert.equal(new Set(ids).size, ids.length, 'Duplicate ID on ' + url)
    for (const node of all(doc)) {
      const ref = attr(node, 'href') ?? attr(node, 'src')
      if (ref === undefined) continue
      const target = new URL(ref, 'https://waymark.test' + url)
      if (target.origin !== 'https://waymark.test') continue
      const path = decodeURIComponent(target.pathname)
      const error = url + ' → ' + ref
      assert.ok(path.endsWith('/') ? documents.has(path) : existsSync(join(dist, path)), error)
      if (target.hash) {
        assert.ok(all(documents.get(path)).some(n => attr(n, 'id') === decodeURIComponent(target.hash.slice(1))), error)
      }
    }
  }
  for (const { url, sections } of site.docs) {
    const links = all(main(url), 'aside').flatMap(aside => all(aside, 'a')).map(a => attr(a, 'href'))
    assert.deepEqual(links, [...site.docs.map(p => p.url), ...sections.map(s => '#' + s.id)], url)
  }
})

test('journal and directory previews carry the source metadata and link to their entries', () => {
  for (const [url, entries] of [['/blog/', site.posts], ['/directory/', site.walks]]) {
    const cards = all(main(url), 'article')
    assert.equal(cards.length, entries.length)
    for (const [index, { title, url, kind, meta, image }] of entries.entries()) {
      const card = cards[index]
      const heading = all(card, 'h2')[0]
      assert.equal(text(heading), title)
      assert.equal(attr(all(heading, 'a')[0], 'href'), url)
      assert.deepEqual(all(card, 'img').map(img => attr(img, 'src')), image ? [image.href] : [])
      if (kind === 'post') {
        assert.equal(attr(all(card, 'time')[0], 'datetime'), meta.date)
        assert.ok(text(card).includes(meta.author))
      } else {
        assert.equal(text(all(card, 'small')[0]), meta.region)
        assert.deepEqual(all(card, 'li').map(text), [meta.distance, meta.duration, meta.level])
      }
    }
  }
})

test('the API sample, individual files and directory JSON match the walk sources', () => {
  const records = JSON.parse(read('directory/index.json'))
  assert.equal(records.length, site.walks.length)
  for (const { url, title, meta, image, summary } of site.walks) {
    const record = JSON.parse(read(url.slice(0, -1) + '.json'))
    const { region, distance, duration, level } = meta
    assert.deepEqual(record, { title, region, distance, duration, level, url, image: image?.href ?? '', summary })
    assert.deepEqual(records.find(item => item.url === url), record)
  }
  const example = all(main('/api/'), 'pre')[0]
  const request = text(all(example, 'samp')[0])
  assert.match(request, /^GET \/directory\//)
  assert.deepEqual(JSON.parse(text(all(example, 'code')[0])), JSON.parse(read(request.slice(4))))
  const docsSample = all(main('/docs/api/'), 'code').map(text).find(value => value.startsWith('{'))
  const sample = JSON.parse(docsSample)
  assert.deepEqual(sample, records.find(record => record.url === sample.url))
})

test('the slide deck preserves the title and every second-level heading in order', () => {
  const page = site.byURL.get('/slides/')
  const slides = all(main(page.url), 'section')
  assert.equal(slides.length, page.sections.length + 1)
  assert.equal(text(all(slides[0], 'h1')[0]), page.title)
  assert.deepEqual(slides.slice(1).map(slide => text(all(slide, 'h2')[0])), page.sections.map(s => s.title))
})

test('the marketing page renders linked walks, a comparison and native FAQ controls', () => {
  const home = main('/')
  const cards = all(home, 'article')
  assert.ok(cards.length)
  for (const card of cards) {
    const link = all(all(card, 'h3')[0], 'a')[0]
    const entry = site.byURL.get(attr(link, 'href'))
    assert.equal(entry.kind, 'walk')
    assert.equal(text(all(card, 'p')[0]), text(all(main(entry.url), 'p')[0]))
  }
  assert.ok(all(home, 'table').length)
  const answers = all(home, 'details')
  assert.ok(answers.length)
  for (const answer of answers) assert.match(text(all(answer, 'summary')[0]), /\?$/)
})

test('prose links and ordinary lists stay prose, and repeated headings get distinct anchors', () => {
  const page = parsePage('sample.md', '# Title\n\nIntro [link](/docs/).\n\n## One\n\n- [Docs](/docs/)\n\n## One\n\n- Plain')
  const html = renderMain(page, site)
  assert.match(html, /<p>Intro <a href="\/docs\/">link<\/a>\.<\/p>/)
  assert.equal((html.match(/<ul>/g) ?? []).length, 2)
  assert.deepEqual(page.sections.map(s => s.id), ['one', 'one-2'])
})
