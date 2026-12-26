import { defineConfig } from '@playwright/test'

if (!process.env.VITE_BACKEND_URL) throw new Error('Run through the isolated browserFlow Maven test.')

export default defineConfig({
  testDir: './e2e',
  outputDir: '../target/browser-results',
  timeout: 90000,
  reporter: 'list',
  use: {
    channel: 'chrome',
    baseURL: 'http://localhost:5191',
    screenshot: 'only-on-failure',
    actionTimeout: 7000,
  },
  webServer: {
    command: 'node node_modules/vite/bin/vite.js --port 5191 --strictPort',
    url: 'http://localhost:5191',
  },
})
