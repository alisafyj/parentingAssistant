import type { Plugin } from 'vite'

/**
 * Taro 小程序：当 vendors manualChunk 中只有样式转出为 vendors.wxss、无任何 JS 时，
 * Rollup 可能不产出 vendors.js，但生成后的 app.js 仍会 require("./vendors.js")，
 * 微信运行时即报「module 'vendors.js' is not defined」，页面无法注册。
 * 占位文件无逻辑，仅占位满足 require。
 */
export function ensureMiniVendorsJs (): Plugin {
  return {
    name: 'xiaozhou-ensure-mini-vendors-js',
    apply: 'build',
    generateBundle (_options, bundle) {
      const hasVendorScript = Object.prototype.hasOwnProperty.call(bundle, 'vendors.js')
      if (!hasVendorScript) {
        this.emitFile({
          type: 'asset',
          fileName: 'vendors.js',
          source: '"use strict";\n',
        })
      }
    },
  }
}
