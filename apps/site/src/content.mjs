import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { escape, figure, markdown, only, parseDocument, renderBlocks, renderSection, sidebar } from '../../../package/cli/markdown.mjs'

export { escape }

function pageKind(url) {
  if (url === '/blog/') return 'blog'
  if (url === '/directory/') return 'directory'
  if (url.startsWith('/blog/')) return 'post'
  if (url.startsWith('/directory/')) return 'walk'
  if (url.startsWith('/docs/')) return 'docs'
  if (url.startsWith('/slides/')) return 'slides'
  return 'home'
}

export function parsePage(file, source) {
  const url = '/' + file.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '/')
  const kind = pageKind(url)
  const page = parseDocument(file, source, { strict: true })
  const fields = { walk: ['distance','duration','level','region'], post: ['author','date'], docs: ['order'] }
  for (const key of fields[kind] ?? []) {
    if (page.meta[key] == null) throw Error(`Missing ${key} in ${file}`)
  }
  return { ...page, url, kind }
}

export function loadSite(directory) {
  const pages = readdirSync(directory, { recursive: true }).filter(f => f.endsWith('.md')).sort()
    .map(file => parsePage(file, readFileSync(join(directory, file), 'utf8')))
  const byURL = new Map(pages.map(p => [p.url, p]))
  if (pages.length !== byURL.size) throw Error('Multiple Markdown files map to one URL')
  const posts = pages.filter(p => p.kind === 'post').sort((a,b) => b.meta.date.localeCompare(a.meta.date))
  const walks = pages.filter(p => p.kind === 'walk').sort((a,b) => a.title.localeCompare(b.title))
  const docs = pages.filter(p => p.kind === 'docs').sort((a,b) => a.meta.order - b.meta.order)
  const records = walks.map(({title, meta, url, image, summary}) => ({
    title, region: meta.region, distance: meta.distance, duration: meta.duration, level: meta.level,
    url, image: image?.href ?? '', summary
  }))
  const json = new Map(records.map(record => [record.url.slice(0, -1) + '.json', record]))
  json.set('/directory/index.json', records)
  return { pages, byURL, posts, walks, docs, json }
}

function date(value) {
  const formatted = new Date(value).toLocaleDateString('en-GB', { day:'numeric', month:'long', year:'numeric', timeZone:'UTC' })
  return `<time datetime="${escape(value)}">${formatted}</time>`
}

function facts(meta) {
  return `<ul>${[meta.distance, meta.duration, meta.level].map(value => `<li>${escape(value)}</li>`).join('')}</ul>`
}

function card(page, level = 'h2') {
  const {url, title, summary, image, meta, kind} = page
  const walk = kind === 'walk'
  return `<article>
  ${figure(image, url)}
  <header>
    <small>${walk ? escape(meta.region) : date(meta.date)}</small>
    <${level}><a href="${url}">${escape(title)}</a></${level}>
    <p>${markdown.parseInline(summary)}</p>
  </header>
  <footer>${walk ? facts(meta) : `<small>By ${escape(meta.author)}</small>`}</footer>
</article>`
}

// Only link-only lists of known collection entries on landing pages become
// previews. A list of ordinary links, or any list in an article, stays a list.
function linkedEntries(token, site) {
  if (token.type !== 'list' || token.ordered) return
  const entries = token.items.map(item => {
    const inline = item.tokens[0]?.tokens
    if (item.tokens.length !== 1 || inline?.length !== 1 || inline[0].type !== 'link') return
    const page = site.byURL.get(inline[0].href)
    if (page && ['walk', 'post'].includes(page.kind)) return { ...page, title: inline[0].text }
  })
  if (entries.length && entries.every(Boolean)) return entries
}

function landingBlock(token, site) {
  const entries = linkedEntries(token, site)
  if (entries) return entries.map(entry => card(entry, 'h3')).join('\n')
  if (token.type === 'code' && token.lang === 'http' && token.text.startsWith('GET ')) {
    const response = site.json.get(token.text.slice(4))
    if (!response) throw Error(`Unknown example request ${token.text}`)
    return `<pre><samp>${escape(token.text)}</samp>\n<code>${escape(JSON.stringify(response, null, 2))}</code></pre>`
  }
}

function indexPage(page, site) {
  const listing = page.kind === 'directory'
  const entries = listing ? site.walks : site.posts
  const levels = [...new Set(site.walks.map(p => p.meta.level))].sort()
  const filter = listing ? `<form role="search" hidden>
    <input type="search" placeholder="Search walks or regions" aria-label="Search walks or regions">
    <select aria-label="Difficulty"><option value="">All levels</option>${levels.map(l => `<option>${escape(l)}</option>`).join('')}</select>
    <output aria-live="polite"></output>
  </form>` : ''
  return `${filter}<section aria-label="${escape(page.title)}">\n${entries.map(p => card(p)).join('\n')}\n</section>`
}

function siblings(page, pages) {
  const i = pages.indexOf(page)
  const prev = pages[i-1], next = pages[i+1]
  return `<footer><nav aria-label="Adjacent pages">
    ${prev ? `<a href="${prev.url}" rel="prev">${escape(prev.title)}</a>` : ''}
    ${next ? `<a href="${next.url}" rel="next">${escape(next.title)}</a>` : ''}
  </nav></footer>`
}

export function renderMain(page, site) {
  const { kind, title, meta, intro, sections } = page
  const special = kind === 'home' ? token => landingBlock(token, site) : undefined
  let context = '', byline = ''
  if (kind === 'walk') {
    context = `<small><a href="/directory/">Walks</a> / ${escape(meta.region)}</small>`
    byline = facts(meta)
  }
  if (kind === 'post') {
    context = `<small><a href="/blog/">Journal</a> / ${date(meta.date)}</small>`
    byline = `<address>By ${escape(meta.author)}</address>`
  }
  const first = intro.findIndex(t => only(t, 'image'))
  const split = first < 0 ? intro.length : first
  const head = `${context}<h1>${escape(title)}</h1>
${renderBlocks(intro.slice(0, split), page, special)}
${byline}
${renderBlocks(intro.slice(split), page, special)}`
  const body = sections.map(section => renderSection(section, page, special)).join('\n')
  const content = `<header>\n${head}\n</header>\n${body}`
  if (kind === 'slides') return `<section>${head}</section>\n${body}`
  if (kind === 'docs') {
    const toc = sections.map(s => ({title:s.title, url:'#' + s.id}))
    return `${sidebar('Field guide', site.docs, page.url)}
<article>${content}${siblings(page, site.docs)}</article>
${toc.length ? sidebar('On this page', toc) : ''}`
  }
  if (kind === 'post' || kind === 'walk') {
    return `<article>${content}${siblings(page, kind === 'post' ? site.posts : site.walks)}</article>`
  }
  if (kind === 'directory' || kind === 'blog') return content + indexPage(page, site)
  return content
}
