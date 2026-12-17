import { defineConfig } from 'vite'
import { join } from 'node:path'
import { assets, build, root, styles } from './src/build.mjs'

// Serve the exact static output, refreshing it when a source changes.
export default defineConfig(({ isPreview }) => ({
  root: isPreview ? root : join(root, 'dist'),
  appType: 'mpa',
  publicDir: false,
  plugins: [{
    name: 'waymark',
    configureServer(server) {
      build()
      const sources = [join(root, 'content'), join(root, 'public'), styles, assets]
      server.watcher.add(sources)
      let timer
      server.watcher.on('all', (_, file) => {
        if (!sources.some(folder => file.startsWith(folder + '/'))) return
        clearTimeout(timer)
        timer = setTimeout(() => {
          try {
            build()
            server.ws.send({ type:'full-reload' })
          } catch (error) {
            server.config.logger.error(error.stack)
          }
        }, 80)
      })
    }
  }]
}))
