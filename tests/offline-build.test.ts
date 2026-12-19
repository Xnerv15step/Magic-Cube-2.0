import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildOfflineWorker } from '../scripts/offline-build'

describe('離線資源建置', () => {
  it('遞迴列出所有資源，內容改變時更新版本，不把 sw.js 本身列入', () => {
    const root = mkdtempSync(join(tmpdir(), 'cube-offline-'))
    const template = "const revision = '__CUBE_BUILD__'; const files = /*__FILES__*/ {}"
    try {
      mkdirSync(join(root, 'images'))
      writeFileSync(join(root, 'index.html'), 'hello')
      writeFileSync(join(root, 'images', 'cube.png'), 'img')
      const first = buildOfflineWorker(root, template)
      expect(first.paths).toEqual(['images/cube.png', 'index.html'])
      expect(first.bytes).toBe(8)
      expect(readFileSync(join(root, 'sw.js'), 'utf8')).toContain(first.revision)
      expect(buildOfflineWorker(root, template).revision).toBe(first.revision)
      writeFileSync(join(root, 'index.html'), 'world')
      expect(buildOfflineWorker(root, template).revision).not.toBe(first.revision)
      expect(buildOfflineWorker(root, template + ';').revision).not.toBe(first.revision)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })
})
