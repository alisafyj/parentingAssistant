import type { UserConfigExport } from '@tarojs/cli'

/**
 * 开发环境：H5 预览端口与后端 Nest（默认 3000）错开，避免同时调试时冲突。
 * 小程序 dev:weapp 不占用该端口；仅 npm run dev:h5 时使用。
 */
export default {
  mini: {},
  h5: {
    devServer: {
      port: 5173,
      host: '0.0.0.0',
    },
  },
} satisfies UserConfigExport<'vite'>
