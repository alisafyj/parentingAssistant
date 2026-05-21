/**
 * 小程序构建后补丁：保证 app.json 与各 Tab 页 index.json 含 navigationStyle=custom。
 *
 * 部分页面在 watch 增量构建时 index.json 会丢失 pageConfig，导致仍显示微信默认顶栏。
 */
import fs from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

const TAB_PAGE_JSON_PATHS = [
  'pages/index/index.json',
  'pages/growth/index.json',
  'pages/ai-assistant/index.json',
  'pages/early-edu/index.json',
  'pages/mine/index.json',
]

function mergeJsonFile(filePath: string, patch: Record<string, unknown>): void {
  if (!fs.existsSync(filePath)) {
    return
  }
  const raw = fs.readFileSync(filePath, 'utf8')
  const json = JSON.parse(raw) as Record<string, unknown>
  fs.writeFileSync(filePath, JSON.stringify({ ...json, ...patch }, null, 2))
}

export function ensureWeappCustomNav(): Plugin {
  return {
    name: 'xiaozhou-ensure-weapp-custom-nav',
    apply: 'build',
    closeBundle() {
      const outDir = path.resolve(process.cwd(), 'dist')
      const appJsonPath = path.join(outDir, 'app.json')
      if (!fs.existsSync(appJsonPath)) {
        return
      }

      const app = JSON.parse(fs.readFileSync(appJsonPath, 'utf8')) as {
        window?: Record<string, unknown>
      }
      app.window = {
        ...(app.window ?? {}),
        navigationStyle: 'custom',
        navigationBarBackgroundColor: '#FFD1D1',
        navigationBarTextStyle: 'black',
        navigationBarTitleText: '小周育儿',
      }
      fs.writeFileSync(appJsonPath, JSON.stringify(app, null, 2))

      for (const relative of TAB_PAGE_JSON_PATHS) {
        mergeJsonFile(path.join(outDir, relative), {
          navigationStyle: 'custom',
        })
      }
    },
  }
}
