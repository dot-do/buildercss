import { Marked } from 'marked'
import { parse } from 'yaml'

export function escape(text) {
  return String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
}

// The CLI handles plain Markdown from disk or a pipe. Treat inline HTML as
// text and allow relative links and ordinary web links only.
function address(href) {
  const compact = href.replace(/[\s\u0000-\u001f]/g, '')
  if (/^(?:https?:|mailto:|tel:|\/\/)/i.test(compact)) return href
  if (/^[^/?#]*:/.test(compact)) return '#'
  return href.replace(/^([^?#]*)\.md(?=[?#]|$)/i, '$1.html')
}

function imageTag(image) {
  return `<img src="${escape(image.href)}" alt="${escape(image.text)}">`
}

export function figure(image, href) {
  if (!image) return ''
  const img = imageTag(image)
  return `<figure>${href ? `<a href="${escape(href)}">${img}</a>` : img}</figure>`
}

const code = ({ text }) => `<pre><code>${escape(text)}</code></pre>`
export const markdown = new Marked({
  renderer: {
    code,
    html: token => escape(token.text),
    link(token) {
      const title = token.title ? ` title="${escape(token.title)}"` : ''
      return `<a href="${escape(address(token.href))}"${title}>${this.parser.parseInline(token.tokens)}</a>`
    },
    image: imageTag
  }
})

export function only(token, type) {
  return token.type === 'paragraph' && token.tokens.length === 1 && token.tokens[0].type === type
    ? token.tokens[0] : undefined
}

// The same outline feeds articles, contents navigation and slide decks.
export function parseDocument(file, source, { strict = false } = {}) {
  const front = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source)
  const meta = front ? parse(front[1]) ?? {} : {}
  const tokens = markdown.lexer(source.slice(front?.[0].length ?? 0)).filter(t => t.type !== 'space')
  const heading = tokens[0]?.depth === 1 ? tokens.shift() : null
  if (strict && (!heading || tokens.some(t => t.depth === 1))) throw Error(`${file} needs one opening H1`)
  const title = heading?.text ?? String(meta.title ?? file.split('/').pop().replace(/\.md$/i, ''))
  const sections = []
  const used = new Set(['main', 'appearance', 'source'])
  let blocks = []
  const intro = blocks
  for (const token of tokens) {
    if (token.depth !== 2) {
      blocks.push(token)
      continue
    }
    const base = token.text.toLowerCase().replace(/[^\p{Letter}\p{Number}]+/gu, '-').replace(/^-|-$/g, '') || 'section'
    let id = base
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`
    used.add(id)
    blocks = []
    sections.push({ title: token.text, id, blocks })
  }
  const image = intro.map(t => only(t, 'image')).find(Boolean)
  const summary = intro.find(t => t.type === 'paragraph' && !only(t, 'image') && !only(t, 'link'))?.text ?? ''
  return { file, title, summary, image, meta, intro, sections }
}

export function renderBlocks(blocks, page, renderSpecial) {
  return blocks.map(token => {
    const image = only(token, 'image')
    if (image) return figure(image)
    const action = only(token, 'link')
    if (action && ['home', 'slides'].includes(page.kind)) return markdown.parseInline(action.raw)
    return renderSpecial?.(token) ?? markdown.parser([token]).trim()
  }).join('\n')
}

export function renderSection(section, page, renderSpecial) {
  const { title, id, blocks } = section
  const heading = `<h2 id="${id}">${markdown.parseInline(title)}</h2>`
  let body = ''
  if (page.kind === 'home' && blocks[0]?.depth === 3 &&
      blocks.filter(t => t.depth === 3).every(t => t.text.endsWith('?'))) {
    for (const block of blocks) {
      if (block.depth === 3) {
        if (body) body += '</details>\n'
        body += `<details><summary>${markdown.parseInline(block.text)}</summary>`
      } else body += markdown.parser([block])
    }
    body += '</details>'
  } else body = renderBlocks(blocks, page, renderSpecial)
  return `<section>\n${heading}\n${body}\n</section>`
}

export function sidebar(title, links, current) {
  return `<aside><nav aria-label="${title}"><strong>${title}</strong><ul>
    ${links.map(l => `<li><a href="${escape(l.url)}"${current === l.url ? ' aria-current="page"' : ''}>${escape(l.title)}</a></li>`).join('\n')}
  </ul></nav></aside>`
}
