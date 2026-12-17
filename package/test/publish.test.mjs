import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, realpath, rm, stat, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, dirname, isAbsolute, join } from 'node:path'
import { test } from 'node:test'
import { publish } from '../cli/publish.mjs'

async function fixture(t, exitCode) {
  // The stub directory is the entire PATH. A real deployment is never reachable.
  const bin = await mkdtemp(join(tmpdir(), 'buildercss-stub-'))
  const env = process.env
  t.after(async () => {
    process.env = env
    await rm(bin, { recursive: true, force: true })
  })
  process.env = {
    ...env, PATH: bin, CLOUDFLARE_ACCOUNT_ID: 'caller', CLOUDFLARE_API_TOKEN: 'secret',
    CF_API_KEY: 'secret', CLOUDFLARE_AUTH_USE_KEYRING: 'true', WRANGLER_CONFIG: '/caller/wrangler.json'
  }
  if (exitCode !== undefined) {
    await symlink(process.execPath, join(bin, 'node'))
    await writeFile(join(bin, 'wrangler'), `#!/usr/bin/env node
      const fs = require('node:fs')
      const { HOME, XDG_CONFIG_HOME, CLOUDFLARE_AUTH_USE_KEYRING } = process.env
      fs.writeFileSync(__dirname + '/call.json', JSON.stringify({
        args: process.argv.slice(2), cwd: process.cwd(), HOME: fs.realpathSync(HOME),
        XDG_CONFIG_HOME: fs.realpathSync(XDG_CONFIG_HOME), CLOUDFLARE_AUTH_USE_KEYRING,
        inherited: Object.keys(process.env).filter(key => /^(CF_API|CLOUDFLARE_API|CLOUDFLARE_ACCOUNT|WRANGLER_CONFIG)/.test(key)),
        config: JSON.parse(fs.readFileSync('wrangler.json')), page: fs.readFileSync('public/index.html', 'utf8')
      }))
      console.log('Claim URL: https://example.test/claim?claimToken=private')
      console.log('Uploaded assets')
      console.log('  https://buildercss-preview.example.workers.dev')
      process.exitCode = ${exitCode}
    `, { mode: 0o700 })
  }
  let cwd
  async function stage(output) {
    assert.ok(isAbsolute(output))
    assert.equal(basename(output), 'public')
    cwd = await realpath(dirname(output))
    await mkdir(output)
    await writeFile(join(output, 'index.html'), '<h1>Preview</h1>')
  }
  const output = t.mock.method(console, 'log', () => {})
  const errors = t.mock.method(console, 'error', () => {})
  const cleaned = () => assert.rejects(stat(cwd), { code: 'ENOENT' })
  return { bin, stage, cleaned, output, errors }
}

test('publishes only the staged assets to a temporary Cloudflare account', async t => {
  const { bin, stage, cleaned, output, errors } = await fixture(t, 0)
  await publish(stage)
  const call = JSON.parse(await readFile(join(bin, 'call.json'), 'utf8'))
  assert.deepEqual(call.args, ['deploy', '--temporary', '--name', 'buildercss-preview', '--assets', './public', '--latest'])
  assert.equal(call.page, '<h1>Preview</h1>')
  assert.deepEqual(call.config, {})
  assert.deepEqual(call.inherited, [])
  assert.equal(call.CLOUDFLARE_AUTH_USE_KEYRING, 'false')
  assert.equal(call.HOME, call.cwd)
  assert.equal(call.XDG_CONFIG_HOME, call.cwd)
  assert.deepEqual(output.mock.calls.map(c => c.arguments[0]), ['https://buildercss-preview.example.workers.dev'])
  assert.match(errors.mock.calls[0].arguments[0], /claimToken=private/)
  await cleaned()
})

test('reports a failed deployment and removes its working directory', async t => {
  const { stage, cleaned } = await fixture(t, 7)
  await assert.rejects(publish(stage), /Wrangler.*exit 7/)
  await cleaned()
})

test('gives installation guidance when Wrangler is missing', async t => {
  const { stage, cleaned } = await fixture(t)
  await assert.rejects(publish(stage), /npm install -g wrangler@latest/)
  await cleaned()
})

test('a failed render never invokes Wrangler', async t => {
  const { bin, stage, cleaned } = await fixture(t, 0)
  await assert.rejects(publish(async output => {
    await stage(output)
    throw Error('Render failed')
  }), /Render failed/)
  await assert.rejects(stat(join(bin, 'call.json')), { code: 'ENOENT' })
  await cleaned()
})
