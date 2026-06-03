export default defineAppConfig({
  /** 启用隐私相关能力（含 getPhoneNumber 与隐私协议链路），需同时在微信公众平台配置隐私协议 */
  // __usePrivacyCheck__: true,
  pages: [
    'pages/welcome/index',
    'pages/legal/privacy/index',
    'pages/legal/terms/index',
    'pages/legal/disclaimer/index',
    'pages/baby/create/index',
    'pages/index/index',
    'pages/growth/index',
    'pages/growth/solid-food/index',
    'pages/growth/milestones/index',
    'pages/growth/sleep-pattern/index',
    'pages/growth/prenatal-ultrasound-edit/index',
    'pages/growth/prenatal-ultrasound-detail/index',
    'pages/growth/prenatal-ultrasound-trend/index',
    'pages/growth/care-topic-detail/index',
    'pages/growth/care-topics/index',
    'pages/ai-assistant/index',
    'pages/ai-assistant/history/index',
    'pages/early-edu/index',
    'pages/mine/index',
    'pages/mine/baby-edit/index',
    'pages/prenatal/hospital-bag/index',
    'pages/prenatal/week-detail/index',
    'pages/prenatal/birth-transition/index',
    'pages/prenatal/prenatal-edu-detail/index',
    'pages/mine/reminders/index',
    'pages/health/vaccine-schedule/index',
    'pages/health/vaccine-schedule/settings/index',
    'pages/health/vaccine-schedule/add/index',
    'pages/mine/reports/detail/index',
    'pages/mine/export/index',
    'pages/mine/settings/index',
    'pages/mine/skin/index',
    'pages/mine/help/index',
  ],
  window: {
    /** 全站隐藏微信自带顶部导航，由各页自定义顶栏（如 BabyStatusBar） */
    navigationStyle: 'custom',
    navigationBarBackgroundColor: '#FFD1D1',
    navigationBarTextStyle: 'black',
    navigationBarTitleText: '小周育儿',
  },
  tabBar: {
    custom: true,
    color: '#999',
    selectedColor: '#FF6B6B',
    backgroundColor: '#fff',
    list: [
      {
        pagePath: 'pages/index/index',
        text: '首页'
      },
      {
        pagePath: 'pages/growth/index',
        text: '成长'
      },
      {
        pagePath: 'pages/ai-assistant/index',
        text: 'AI助手'
      },
      {
        pagePath: 'pages/early-edu/index',
        text: '陪伴'
      },
      {
        pagePath: 'pages/mine/index',
        text: '我的'
      }
    ]
  },
  permission: {
    'scope.record': {
      desc: '用于 AI 助手语音提问',
    },
  },
})