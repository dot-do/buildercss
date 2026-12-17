import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { stripVTControlCharacters } from 'node:util'

const install = 'Install Wrangler 4.102.0 or later (npm install -g wrangler@latest) and check your PATH.'

async function deploy(cwd) {
  // Keep credentials, project configuration and temporary account state out of the caller's profile.
  const env = {
    PATH: process.env.PATH, HOME: cwd, USERPROFILE: cwd, APPDATA: cwd, LOCALAPPDATA: cwd,
    XDG_CONFIG_HOME: cwd, CLOUDFLARE_AUTH_USE_KEYRING: 'false', WRANGLER_SEND_METRICS: 'false'
  }
  const args = ['deploy', '--temporary', '--name', 'buildercss-preview', '--assets', './public', '--latest']
  try {
    const child = spawn('wrangler', args, { cwd, env, stdio: ['inherit', 'pipe', 'inherit'] })
    // A shell can safely capture the shareable URL. Keep diagnostics and the
    // bearer credential for claiming the deployment on stderr.
    createInterface({ input: child.stdout }).on('line', line => {
      const url = stripVTControlCharacters(line).trim()
      if (/^https:\/\/[a-z0-9.-]+\.workers\.dev\/?$/i.test(url)) console.log(url)
      else console.error(line)
    })
    const [code, signal] = await once(child, 'close')
    if (code !== 0) throw Error(`Wrangler temporary deployment failed (${signal || 'exit ' + code}). ${install}`)
  } catch (error) {
    if (error.code === 'ENOENT') throw Error('Wrangler not found. ' + install, { cause: error })
    throw error
  }
}

export async function publish(stage) {
  const cwd = await mkdtemp(resolve(tmpdir(), 'buildercss-preview-'))
  try {
    await stage(join(cwd, 'public'))
    // Stop config discovery here even if TMPDIR is inside a Worker project.
    await writeFile(join(cwd, 'wrangler.json'), '{}')
    await deploy(cwd)
  } finally {
    await rm(cwd, { recursive: true, force: true })
  }
}
