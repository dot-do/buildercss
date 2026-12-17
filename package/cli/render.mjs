import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { posix } from 'node:path'
import { appearance, controls, options, restore } from './appearance.mjs'
import { escape, parseDocument, renderBlocks, renderSection, sidebar } from './markdown.mjs'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')

// Inline the same CSS cascade as the public entry point. An exported HTML
// document works from disk, with no CDN, browser extension or local server.
function stylesheet() {
  const css = read('../styles/builder.css').replace(/@import '\.\/([^']+)' layer\((\w+)\);/g,
    (_, path, layer) => `@layer ${layer} {\n${read('../styles/' + path)}\n}`)
  return css + read('assets/appearance.css') + `
body:not([data-page="slides"]):has(#appearance:not([hidden])) { padding-bottom: 6rem; }
main > aside nav { max-height: 70vh; overflow: auto; }
@media (max-width: 700px) { main > aside nav { max-height: 11rem; } }`
}

function documentBody(page, files) {
  const { file, kind, title, sections, intro } = page
  const h1 = `<h1>${escape(title)}</h1>`
  const body = sections.map(section => renderSection(section, page)).join('\n')
  if (kind === 'slides') return `<section>${h1}\n${renderBlocks(intro, page)}</section>\n${body}\n${controls}`
  if (kind === 'home') return `<header>${h1}\n${renderBlocks(intro, page)}</header>\n${body}`
  const start = intro.length ? `<section>${renderBlocks(intro, page)}</section>` : ''
  const article = `<article><header>${h1}</header>\n${start}\n${body}</article>`
  if (kind !== 'docs') return article
  const paths = files.includes('index.md') ? files : ['index.md', ...files]
  const pages = paths.map(path => {
    const relative = posix.relative(posix.dirname(file), path).replace(/\.md$/i, '.html')
    return {
      url: relative.split('/').map(encodeURIComponent).join('/'),
      title: path === 'index.md' ? 'Index' : path.replace(/\.md$/i, '')
    }
  })
  const toc = sections.map(s => ({ title: s.title, url: '#' + s.id }))
  return `${sidebar('Pages', pages, pages[paths.indexOf(file)].url)}
${article}
${toc.length ? sidebar('On this page', toc) : ''}`
}

const hash = js => `'sha256-${createHash('sha256').update(js).digest('base64')}'`

export function renderer(settings) {
  const css = stylesheet()
  const keys = Object.keys(options)
  const attrs = keys.map(k => `data-${k}="${settings[k] ?? options[k][0]}"`).join(' ')
  const init = restore(keys.filter(k => settings[k] != null))
  const js = read('assets/appearance.js') + (settings.slides ? '\n;' + read('assets/slides.js') : '')
  const policy = `default-src 'none'; base-uri 'none'; form-action 'none'; img-src 'self' data:; style-src 'unsafe-inline'; script-src ${hash(init)} ${hash(js)}`
  return (source, file, files) => {
    const page = parseDocument(file, source)
    page.kind = settings.slides ? 'slides' : settings.home ? 'home' : files ? 'docs' : 'post'
    return `<!doctype html>
<html lang="en" ${attrs}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="${policy}">
  <title>${escape(page.title)}</title>
  <script>${init}</script>
  <style>${css}</style>
</head>
<body data-page="${page.kind}">
  <a href="#main">Skip to content</a>
  <main id="main">
${documentBody(page, files)}
  </main>
  ${appearance()}
  <script>${js}</script>
</body>
</html>
`
  }
}
