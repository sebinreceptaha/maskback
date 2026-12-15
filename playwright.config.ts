import { defineConfig } from '@playwright/test'

// Locally the Edge that is already installed is used, so no browser download is needed. CI installs Chromium.
export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.e2e.ts',
  use: { baseURL: 'http://localhost:5287', channel: process.env.CI ? undefined : 'msedge', acceptDownloads: true },
  webServer: { command: 'npm run dev', url: 'http://localhost:5287', reuseExistingServer: true },
})
