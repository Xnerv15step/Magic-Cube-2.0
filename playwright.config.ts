import { defineConfig, devices } from '@playwright/test'
import { env } from 'node:process'

export default defineConfig({
  testDir: './tests/e2e',
  use: {
    baseURL: 'http://127.0.0.1:4173/Magic-Cube-2.0/',
    ...devices['Desktop Chrome'],
    launchOptions: env.CHROMIUM_PATH ? { executablePath: env.CHROMIUM_PATH } : {},
  },
  webServer: {
    command:
      'npm run build && npm run preview -- --host 127.0.0.1 --port 4173 --strictPort --base /Magic-Cube-2.0/',
    url: 'http://127.0.0.1:4173/Magic-Cube-2.0/',
    reuseExistingServer: false,
  },
})
