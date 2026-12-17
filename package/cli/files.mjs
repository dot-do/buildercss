import { once } from 'node:events'
import { lstat, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { basename, dirname, extname, join, parse, posix, resolve, sep } from 'node:path'

const markdown = /\.md$/i
const html = file => file.replace(markdown, '.html')
const images = new Map(Object.entries({
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.avif': 'image/avif'
}))
const imageType = name => images.get(extname(name).toLowerCase())
const allowed = name => name && !/^(?:\.|(?:node_modules|build|dist)$)|[\\:\x00-\x1f]/i.test(name)

function absolute(path) {
  // macOS exposes its system temporary directories through these aliases.
  const file = resolve(path)
  return process.platform === 'darwin' ? file.replace(/^\/(tmp|var)(?=\/|$)/, '/private/$1') : file
}

// Check parents as well as the leaf. Never follow a symlink into a different tree.
async function inspect(path, create = false) {
  let current = parse(path).root
  let stat
  for (const part of path.slice(current.length).split(sep)) {
    current = join(current, part)
    try {
      stat = await lstat(current)
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      if (!create) return
      await mkdir(current)
      stat = await lstat(current)
    }
    if (stat.isSymbolicLink()) return
  }
  return stat
}

async function checkInput(path) {
  const stat = await inspect(path)
  if (!allowed(basename(path)) ||
      !(stat?.isDirectory() || (stat?.isFile() && markdown.test(path)))) {
    throw Error('Expected a readable Markdown file or directory without symlinks')
  }
  return stat
}

export async function readMarkdown(inputPath) {
  const input = absolute(inputPath)
  if (!(await checkInput(input)).isFile()) throw Error('Expected a Markdown file')
  return readFile(input, 'utf8')
}

async function discover(root, output) {
  const files = []
  async function visit(dir) {
    for (const entry of await readdir(join(root, dir), { withFileTypes: true })) {
      if (!allowed(entry.name)) continue
      const file = posix.join(dir, entry.name)
      if (entry.isDirectory() && join(root, file) !== output) await visit(file)
      if (entry.isFile() && markdown.test(file)) files.push(file)
    }
  }
  await visit('')
  return files.sort()
}

function indexSource(files) {
  return '# Pages\n\n' + files.map(file => {
    const label = file.replace(markdown, '').replace(/[\[\]*_<>~\x60]/g, '\\$&')
    const href = file.split('/').map(encodeURIComponent).join('/').replaceAll('(', '%28').replaceAll(')', '%29')
    return '- [' + label + '](' + href + ')'
  }).join('\n')
}

async function collection(input, render, output) {
  const single = (await checkInput(input)).isFile()
  const root = single ? dirname(input) : input
  const files = single ? [basename(input)] : await discover(root, output)
  const pages = new Map(files.map(file => [single ? 'index.html' : html(file), file]))
  if (pages.size !== files.length) throw Error('Multiple Markdown files map to the same HTML path')
  if (!pages.has('index.html')) pages.set('index.html', 'index.md')
  async function page(file) {
    const source = files.includes(file) ? await readMarkdown(join(root, file)) : indexSource(files)
    return render(source, file, single ? undefined : files)
  }
  return { root, single, files, pages, page }
}

// Use rendered URLs so reference-style Markdown images work too.
function referencedImages(document, file) {
  const names = new Set()
  for (const [, , url] of document.matchAll(/<img\b[^>]*?\ssrc=(["'])(.*?)\1/gi)) {
    if (/^(?:[a-z][\w+.-]*:|\/\/)/i.test(url)) continue
    let path
    try {
      path = decodeURIComponent(url.split(/[?#]/)[0]
        .replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&'))
    } catch { continue }
    const name = posix.join(path.startsWith('/') ? '' : posix.dirname(file), path.replace(/^\//, ''))
    if (imageType(name) && name.split('/').every(allowed)) names.add(name)
  }
  return names
}

export async function serve(inputPath, { port, render }) {
  const input = absolute(inputPath)
  const isSingle = (await checkInput(input)).isFile()
  const server = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Cache-Control', 'no-store')
    const fail = status => res.writeHead(status).end()
    const local = '127.0.0.1:' + server.address().port
    if (req.headers.host !== local && req.headers.host !== 'localhost:' + server.address().port) return fail(403)
    if (!['GET', 'HEAD'].includes(req.method)) return fail(405)
    try {
      const path = decodeURIComponent(req.url.split(/[?#]/)[0])
      const name = path.slice(1) + (path.endsWith('/') ? 'index.html' : '')
      if (!path.startsWith('/') || !name.split('/').every(allowed)) return fail(404)
      const type = imageType(name)
      if (type) {
        if (isSingle) {
          const file = basename(input)
          const document = render(await readMarkdown(input), file, undefined)
          if (!referencedImages(document, file).has(name)) return fail(404)
        }
        const image = join(isSingle ? dirname(input) : input, name)
        if (!(await inspect(image))?.isFile()) return fail(404)
        const body = await readFile(image)
        return res.writeHead(200, { 'Content-Type': type }).end(body)
      }
      if (!html(name).endsWith('.html')) return fail(404)
      const { single, files, pages, page } = await collection(input, render)
      if (single !== isSingle) return fail(404)
      const file = single && name !== 'index.html' ? files.find(f => html(f) === html(name)) : pages.get(html(name))
      if (!file) return fail(404)
      const body = await page(file)
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(body)
    } catch (error) {
      fail(error instanceof URIError || ['ENOENT', 'ENOTDIR'].includes(error.code) ? 404 : 500)
    }
  })
  server.listen(port, '127.0.0.1')
  await once(server, 'listening')
  return server
}

export async function exportFolder(inputPath, outputDir, { render }) {
  const output = absolute(outputDir)
  const { root, files, pages, page } = await collection(absolute(inputPath), render, output)
  if (root === output || !(await inspect(output, true))?.isDirectory() || (await readdir(output)).length) {
    throw Error('Choose a new or empty output directory without symlinks')
  }
  async function save(name, data) {
    const file = join(output, name)
    if (!(await inspect(dirname(file), true))?.isDirectory()) throw Error('Invalid output path')
    await writeFile(file, data, { flag: 'wx' })
  }
  const assets = new Set()
  for (const [name, file] of pages) {
    const body = await page(file)
    await save(name, body)
    for (const image of referencedImages(body, file)) assets.add(image)
  }
  for (const name of assets) {
    const file = join(root, name)
    if ((await inspect(file))?.isFile()) await save(name, await readFile(file))
  }
  return files.length
}
