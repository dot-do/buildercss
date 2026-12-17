import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { escape, loadSite, renderMain } from './content.mjs'
import { appearance, controls, restore } from '../../../package/cli/appearance.mjs'

export const root = fileURLToPath(new URL('../', import.meta.url))
export const styles = resolve(root, '../../package/styles')
const dist = join(root, 'dist')
const pages = { '/directory/':'Walks', '/blog/':'Journal', '/api/':'API', '/docs/':'Docs', '/slides/':'Slides' }
export const assets = resolve(root, '../../package/cli/assets')
const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 24" width="34" height="24" aria-hidden="true" fill="currentColor"><path d="M0 21 11 2h5L5 21zm8 0L19 2h5L13 21zm8 0 9.5-16.5L34 21z"/></svg>`

function nav(page, footer = false) {
  const links = Object.entries(pages).map(([url, label]) => {
    const current = page.url === url ? 'page' : page.url.startsWith(url) ? 'location' : null
    return `<li><a href="${url}"${current ? ` aria-current="${current}"` : ''}>${label}</a></li>`
  })
  return `<nav aria-label="${footer ? 'Footer' : 'Main'}">
  <strong><a href="/">${mark}Waymark</a></strong>
  <ul>${links.join('')}</ul>
  ${footer ? '<small>A fictional field guide · Built with <a href="/docs/">BuilderCSS</a></small>' : ''}
</nav>`
}

function inspector(page) {
  const button = `  <button type="button" aria-haspopup="dialog" aria-controls="source" aria-label="View page source" title="Markdown and HTML">
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 7-5 5 5 5m10-10 5 5-5 5m-3-14-4 18"/></svg>
  </button>`
  return `${appearance(button)}
<dialog id="source" aria-label="Page source">
  <header><strong>${escape(page.file)}</strong><button type="button" aria-label="Close">×</button></header>
  <div>
    <button type="button" aria-pressed="true">Markdown</button>
    <button type="button" aria-pressed="false">HTML</button>
    <a href="/content/${page.file}" download>Download .md</a>
  </div>
  <pre><code></code></pre>
</dialog>`
}

function render(page, site) {
  const deck = page.kind === 'slides'
  return `<!doctype html>
<html lang="en" data-template="editorial" data-theme="pine" data-mode="auto">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escape(page.title)} · Waymark</title>
  <meta name="description" content="${escape(page.summary)}">
  <link rel="icon" href="/waymark.svg">
  <script>
  ${restore()}
  </script>
  <link rel="stylesheet" href="/css/builder.css">
  <link rel="stylesheet" href="/preview.css">
  <link rel="stylesheet" href="/appearance.css">
  <script defer src="/appearance.js"></script>
  <script defer src="/preview.js"></script>
  ${deck ? '<script defer src="/slides.js"></script>' : ''}
</head>
<body data-page="${page.kind}">
<a href="#main">Skip to content</a>
<header>${nav(page)}</header>
<main id="main">
${renderMain(page, site)}
${deck ? controls : ''}
</main>
<footer>${nav(page, true)}</footer>
${inspector(page)}
</body>
</html>
`
}

function write(file, value) {
  mkdirSync(dirname(file), {recursive:true})
  writeFileSync(file, value)
}

export function build() {
  const site = loadSite(join(root, 'content'))
  const documents = site.pages.map(page => [join(dist, page.url, 'index.html'), render(page, site)])
  // Only replace this app's generated output after all sources parse.
  rmSync(dist, { force: true, recursive: true })
  cpSync(assets, dist, { recursive: true })
  cpSync(join(root, 'public'), dist, { recursive: true })
  for (const page of site.pages) {
    cpSync(join(root, 'content', page.file), join(dist, 'content', page.file))
  }
  cpSync(join(styles, 'families'), join(dist, 'css/families'), { recursive: true })
  cpSync(join(styles, 'builder.css'), join(dist, 'css/builder.css'))
  for (const font of ['inter', 'newsreader', 'jetbrains-mono']) {
    const base = join(root, 'node_modules/@fontsource-variable', font)
    cpSync(join(base, 'files', `${font}-latin-wght-normal.woff2`), join(dist, 'fonts', font + '.woff2'))
    cpSync(join(base, 'LICENSE'), join(dist, 'fonts', font + '-LICENSE.txt'))
  }
  write(join(dist, 'waymark.svg'), mark.replace('currentColor', '#2e6e64'))
  for (const [filename, html] of documents) write(filename, html)
  for (const [url, data] of site.json) write(join(dist, url), JSON.stringify(data, null, 2) + '\n')
  console.log(`Waymark · ${site.pages.length} pages generated from Markdown`)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) build()
