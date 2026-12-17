import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4188'

export default defineConfig({
  testDir: './test',
  testMatch: '**/*.spec.mjs',
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: {
    command: 'pnpm exec vite preview --host 127.0.0.1 --port 4188 --strictPort',
    url: baseURL,
  },
})
