import { cp } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { publish } from '../../../package/cli/publish.mjs'
import { build, root } from './build.mjs'

// Include Waymark's source inspector, illustrations, fonts and JSON examples.
// The generic Markdown CLI only copies rendered pages and referenced images.
build()
await publish(output => cp(join(root, 'dist'), output, {
  recursive: true,
  filter: path => !basename(path).startsWith('.')
}))
