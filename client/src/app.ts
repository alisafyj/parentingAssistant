import { createElement, PropsWithChildren } from 'react'
import { useLaunch } from '@tarojs/taro'
import { configure } from '@nutui/icons-react-taro'
import { AppProvider } from './context/AppContext'
import '@nutui/nutui-react-taro/dist/style.css'
/* 与下面 configure 配套；须用静态 import，小程序下 require(.css) 会被误解析为 .css.js */
import '@nutui/icons-react-taro/dist/style_iconfont.css'
import './app.scss'

/* 微信小程序：icon 用 iconfont + view；H5 等端仍默认 SVG（仅多引入一份字体样式，不影响渲染） */
if (process.env.TARO_ENV === 'weapp') {
  configure({
    useSvg: false,
    tag: 'view',
  })
}

function App({ children }: PropsWithChildren) {
  useLaunch(() => {
    console.log('App launched.')
  })

  return createElement(AppProvider, null, children)
}

export default App
