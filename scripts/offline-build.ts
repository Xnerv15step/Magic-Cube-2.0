import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import type { Plugin } from 'vite'

/** 從最終產物取清單，避免新增頁面或圖片後忘記更新離線資源。 */
export function buildOfflineWorker(outDir: string, workerTemplate: string) {
  const collect = (directory: string): string[] =>
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
      const path = join(directory, entry.name)
      return entry.isDirectory() ? collect(path) : [path]
    })
  const paths = collect(outDir)
    .map((path) => relative(outDir, path).replaceAll('\\', '/'))
    .filter((path) => path !== 'sw.js')
    .sort()
  const hash = createHash('sha256').update(workerTemplate)
  let bytes = 0
  const files: Record<string, string> = {}
  for (const path of paths) {
    const content = readFileSync(join(outDir, path))
    hash.update(path).update('\0').update(content)
    files[path] = createHash('sha256').update(content).digest('hex')
    bytes += content.length
  }
  const revision = hash.digest('hex').slice(0, 20)
  const worker = workerTemplate
    .replace('__CUBE_BUILD__', revision)
    .replace('/*__FILES__*/ {}', JSON.stringify(files))
  writeFileSync(join(outDir, 'sw.js'), worker)
  return { revision, paths, bytes }
}

export function offlinePlugin(): Plugin {
  let outDir: string
  let template: string
  return {
    name: 'magic-cube-offline',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
      template = readFileSync(new URL('./offline-worker.js', import.meta.url), 'utf8')
    },
    closeBundle() {
      const result = buildOfflineWorker(outDir, template)
      console.log(
        `Offline: ${result.paths.length} files, ${(result.bytes / 1024 / 1024).toFixed(2)} MiB; opt-in download.`,
      )
    },
  }
}
