export default defineAppConfig({
  /** 启用隐私相关能力（含 getPhoneNumber 与隐私协议链路），需同时在微信公众平台配置隐私协议 */
  // __usePrivacyCheck__: true,
  pages: [
    'pages/welcome/index',
    'pages/legal/privacy/index',
    'pages/legal/terms/index',
    'pages/baby/create/index',
    'pages/index/index',
    'pages/growth/index',
    'pages/ai-assistant/index',
    'pages/ai-assistant/history/index',
    'pages/early-edu/index',
    'pages/mine/index',
  ],
  window: {
    /** 全站隐藏微信自带顶部导航，由各页自定义顶栏（如 BabyStatusBar） */
    navigationStyle: 'custom',
    navigationBarBackgroundColor: '#FFD1D1',
    navigationBarTextStyle: 'black',
    navigationBarTitleText: '小周育儿',
  },
  tabBar: {
    color: '#999',
    selectedColor: '#FF6B6B',
    backgroundColor: '#fff',
    list: [
      {
        pagePath: 'pages/index/index',
        text: '首页',
        iconPath: 'assets/tabbar/home.png',
        selectedIconPath: 'assets/tabbar/home-active.png'
      },
      {
        pagePath: 'pages/growth/index',
        text: '成长',
        iconPath: 'assets/tabbar/growth.png',
        selectedIconPath: 'assets/tabbar/growth-active.png'
      },
      {
        pagePath: 'pages/ai-assistant/index',
        text: 'AI助手',
        iconPath: 'assets/tabbar/ai.png',
        selectedIconPath: 'assets/tabbar/ai-active.png'
      },
      {
        pagePath: 'pages/early-edu/index',
        text: '早教',
        iconPath: 'assets/tabbar/edu.png',
        selectedIconPath: 'assets/tabbar/edu-active.png'
      },
      {
        pagePath: 'pages/mine/index',
        text: '我的',
        iconPath: 'assets/tabbar/mine.png',
        selectedIconPath: 'assets/tabbar/mine-active.png'
      }
    ]
  }
})