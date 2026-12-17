#!/usr/bin/env node
import { lstat, writeFile } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import { text } from 'node:stream/consumers'
import { parseArgs } from 'node:util'
import { options } from './appearance.mjs'
import { exportFolder, readMarkdown, serve } from './files.mjs'
import { renderer } from './render.mjs'

const usage = `BuilderCSS — view and share Markdown

  buildercss [serve] [file.md|folder] [--port 4321]
  buildercss render <file.md|folder|-> [-o output]
  buildercss publish <file.md|folder>

Serve binds to 127.0.0.1 and prints the URL. Use --port 0 for a free port.
Render reads "-" from stdin and prints HTML unless --out is supplied.
Use --out file.html for a single document or an empty folder for a site.
Publish creates a public temporary Cloudflare preview using Wrangler 4.102+.

  --template  ${options.template.join(' | ')}
  --theme     ${options.theme.join(' | ')}
  --mode      ${options.mode.join(' | ')}
  --slides    Present the opening and each ## section as slides
  --home      Use the marketing layout for a landing page
  -h, --help  Show this help`

async function main() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      out: { type: 'string', short: 'o' },
      port: { type: 'string' },
      template: { type: 'string' },
      theme: { type: 'string' },
      mode: { type: 'string' },
      slides: { type: 'boolean' },
      home: { type: 'boolean' }
    }
  })
  if (values.help) return console.log(usage)
  const command = ['serve', 'render', 'publish'].includes(positionals[0]) ? positionals.shift() : 'serve'
  if (positionals.length > 1 || (!positionals.length && command !== 'serve')) throw Error(usage)
  for (const [key, choices] of Object.entries(options)) {
    if (values[key] != null && !choices.includes(values[key])) throw Error(`--${key} expects ${choices.join(', ')}`)
  }
  if (values.slides && values.home) throw Error('Choose either --slides or --home')
  if (command !== 'render' && values.out != null) throw Error('--out requires render')
  if (command !== 'serve' && values.port != null) throw Error('--port requires serve')
  const render = renderer(values)
  const input = positionals[0] ?? '.'
  const path = resolve(input)
  if (input === '-' && command !== 'render') throw Error('Use "buildercss render -" for stdin')
  if (command === 'serve') {
    const port = values.port ?? '4321'
    if (!/^\d+$/.test(port) || Number(port) > 65535) throw Error('--port expects an integer from 0 to 65535')
    const server = await serve(path, { port: Number(port), render })
    console.log(`http://127.0.0.1:${server.address().port}/`)
    return
  }
  if (command === 'publish') {
    const { publish } = await import('./publish.mjs')
    return publish(output => exportFolder(path, output, { render }))
  }
  const output = values.out
  if (input !== '-' && ((await lstat(path)).isDirectory() || (output && !/\.html?$/i.test(output)))) {
    if (!output) throw Error('Use --out <directory> to render a folder')
    const count = await exportFolder(path, output, { render })
    console.error(`Rendered ${count} Markdown file${count === 1 ? '' : 's'} to ${output}`)
    return
  }
  const source = input === '-' ? await text(process.stdin) : await readMarkdown(path)
  const html = render(source, input === '-' ? 'Document.md' : basename(path))
  if (!output) return process.stdout.write(html)
  if (!/\.html?$/i.test(output)) throw Error('Use --out <file.html> with stdin')
  await writeFile(output, html, { flag: 'wx' })
}

main().catch(error => {
  console.error(`buildercss: ${error.message}`)
  process.exitCode = 1
})
