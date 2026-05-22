/**
 * 微信原生 custom-tab-bar。
 *
 * 使用 flex 布局保证点击区域稳定；Tab 页通过 getTabBar().setData 同步选中态。
 */
const AI_ICON = '/assets/ai_assistant_guest_mode_illustration.png'

const TAB_BAR_LIST = [
  {
    pagePath: '/pages/index/index',
    route: 'pages/index/index',
    text: '首页',
    iconPath: '/assets/icons/tab-home.svg',
    selectedIconPath: '/assets/icons/tab-home-active.svg',
  },
  {
    pagePath: '/pages/growth/index',
    route: 'pages/growth/index',
    text: '成长',
    iconPath: '/assets/icons/tab-growth.svg',
    selectedIconPath: '/assets/icons/tab-growth-active.svg',
  },
  {
    pagePath: '/pages/ai-assistant/index',
    route: 'pages/ai-assistant/index',
    text: 'AI助手',
    iconPath: AI_ICON,
    selectedIconPath: AI_ICON,
    isCenter: true,
  },
  {
    pagePath: '/pages/early-edu/index',
    route: 'pages/early-edu/index',
    text: '早教',
    iconPath: '/assets/icons/tab-edu.svg',
    selectedIconPath: '/assets/icons/tab-edu-active.svg',
  },
  {
    pagePath: '/pages/mine/index',
    route: 'pages/mine/index',
    text: '我的',
    iconPath: '/assets/icons/tab-mine.svg',
    selectedIconPath: '/assets/icons/tab-mine-active.svg',
  },
]

function getSelectedIndex() {
  const pages = getCurrentPages()
  const current = pages[pages.length - 1]
  const route = current && current.route
  const index = TAB_BAR_LIST.findIndex((item) => item.route === route)
  return index >= 0 ? index : 0
}

Component({
  data: {
    selected: 0,
    list: TAB_BAR_LIST,
  },
  lifetimes: {
    attached() {
      this.syncSelected()
    },
  },
  pageLifetimes: {
    show() {
      this.syncSelected()
    },
  },
  methods: {
    syncSelected() {
      this.setData({
        selected: getSelectedIndex(),
      })
    },
    switchTab(event) {
      const index = Number(event.currentTarget.dataset.index)
      const item = TAB_BAR_LIST[index]
      if (!item) {
        return
      }
      if (this.data.selected === index) {
        return
      }

      this.setData({ selected: index })
      wx.switchTab({
        url: item.pagePath,
        fail: () => {
          this.syncSelected()
        },
      })
    },
  },
})
