import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { offlinePlugin } from './scripts/offline-build'

export default defineConfig({
  plugins: [vue(), offlinePlugin()],
  // 相對路徑讓專案站與自訂網域都能載入資源。
  base: './',
  test: {
    include: ['tests/**/*.test.ts'],
    exclude: ['tests/e2e/**'],
  },
})
