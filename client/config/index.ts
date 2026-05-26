import { defineConfig, type UserConfigExport } from '@tarojs/cli'

import devConfig from './dev'
import { ensureMiniVendorsJs } from './ensure-mini-vendors-js'
import { ensureWeappCustomNav } from './ensure-weapp-custom-nav'
import prodConfig from './prod'

// https://taro-docs.jd.com/docs/next/config#defineconfig-辅助函数
export default defineConfig<'vite'>(async (merge) => {
  const baseConfig: UserConfigExport<'vite'> = {
    projectName: 'client',
    date: '2026-5-9',
    designWidth: 750,
    deviceRatio: {
      640: 2.34 / 2,
      750: 1,
      375: 2,
      828: 1.81 / 2
    },
    sourceRoot: 'src',
    outputRoot: 'dist',
    plugins: [
      "@tarojs/plugin-generator"
    ],
    defineConstants: {
    },
    copy: {
      patterns: [
        /** 欢迎页 PNG 体积大，勿通过 import 打进 js；复制为静态资源由 Image 引用 */
        {
          from: 'src/assets/login/',
          to: 'assets/login/',
        },
        /** 创建宝宝档案页图标同样以静态资源引用，避免小图被内联进 js/wxss */
        {
          from: 'src/assets/create/',
          to: 'assets/create/',
        },
        /** 首页仪表盘静态图标与背景 */
        {
          from: 'src/assets/home/',
          to: 'assets/home/',
        },
        /** 游客态示例内容封面 */
        {
          from: 'src/assets/guest/',
          to: 'assets/guest/',
        },
        /** 成长模块顶部背景与记录图标 */
        {
          from: 'src/assets/growth/',
          to: 'assets/growth/',
        },
        /** 我的模块图标与自定义 TabBar 图标以静态资源引用 */
        {
          from: 'src/assets/mine/',
          to: 'assets/mine/',
        },
        {
          from: 'src/assets/icons/',
          to: 'assets/icons/',
        },
        {
          from: 'src/assets/earlyEdu/',
          to: 'assets/earlyEdu/',
        },
        /** 游戏独立封面（按 code 分目录，由 media:games:placeholders 或 AI 批量生成） */
        {
          from: 'src/assets/content/games/',
          to: 'assets/content/games/',
        },
        {
          from: 'src/assets/ai_assistant_guest_mode_illustration.png',
          to: 'assets/ai_assistant_guest_mode_illustration.png',
        },
        /** 微信原生 custom-tab-bar 四件套，Taro 不会自动编译未在 pages 中声明的目录 */
        {
          from: 'src/custom-tab-bar/',
          to: 'custom-tab-bar/',
        },
      ],
      options: {},
    },
    framework: 'react',
    compiler: 'vite',
    modifyViteConfig (viteConfig) {
      viteConfig.build ??= {}
      /**
       * 禁止把图片等资源以 base64 内联进 wxss/js。
       * 欢迎页背景与多枚 PNG 曾被内联，单页体积 >5MB，真机调试上传报 80051（source 超过 2MB 限制）。
       */
      viteConfig.build.assetsInlineLimit = 0
      viteConfig.plugins ??= []
      ;(viteConfig.plugins as unknown[]).push(
        ensureMiniVendorsJs(),
        ensureWeappCustomNav(),
      )
    },
    mini: {
      postcss: {
        pxtransform: {
          enable: true,
          config: {

          }
        },
        cssModules: {
          enable: true, // 启用后仅 *.module.scss 走 CSS Modules
          config: {
            namingPattern: 'module', // 转换模式，取值为 global/module
            generateScopedName: '[name]__[local]___[hash:base64:5]'
          }
        }
      },
    },
    h5: {
      publicPath: '/',
      staticDirectory: 'static',

      miniCssExtractPluginOption: {
        ignoreOrder: true,
        filename: 'css/[name].[hash].css',
        chunkFilename: 'css/[name].[chunkhash].css'
      },
      postcss: {
        autoprefixer: {
          enable: true,
          config: {}
        },
        cssModules: {
          enable: false, // 默认为 false，如需使用 css modules 功能，则设为 true
          config: {
            namingPattern: 'module', // 转换模式，取值为 global/module
            generateScopedName: '[name]__[local]___[hash:base64:5]'
          }
        }
      },
    },
    rn: {
      appName: 'taroDemo',
      postcss: {
        cssModules: {
          enable: false, // 默认为 false，如需使用 css modules 功能，则设为 true
        }
      }
    }
  }


  if (process.env.NODE_ENV === 'development') {
    // 本地开发构建配置（不混淆压缩）
    return merge({}, baseConfig, devConfig)
  }
  // 生产构建配置（默认开启压缩混淆等）
  return merge({}, baseConfig, prodConfig)
})
