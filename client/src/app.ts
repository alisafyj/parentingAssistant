import { createElement, PropsWithChildren } from 'react'
import { useLaunch } from '@tarojs/taro'
import { AppProvider } from './context/AppContext'
import '@nutui/nutui-react-taro/dist/style.css'
import './app.scss'

function App({ children }: PropsWithChildren) {
  useLaunch(() => {
    console.log('App launched.')
  })

  return createElement(AppProvider, null, children)
}

export default App
