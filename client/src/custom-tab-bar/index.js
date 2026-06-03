/**
 * 微信原生 custom-tab-bar。
 *
 * 使用 flex 布局保证点击区域稳定；Tab 页通过 getTabBar().setData 同步选中态。
 */
const AI_ICON = '/assets/ai_assistant_guest_mode_illustration.png'

const ACCENT_COLORS = {
  warm: '#f05f78',
  mint: '#5ec9a8',
  calm: '#6b8cff',
}

function resolveAccentColor() {
  try {
    const raw = wx.getStorageSync('xz_app_accent')
    return ACCENT_COLORS[raw] || ACCENT_COLORS.warm
  } catch (e) {
    return ACCENT_COLORS.warm
  }
}

const TAB_BAR_TEMPLATE = [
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

/** 从本地档案解析早教 Tab 文案：有出生日期 → 早教，否则预产期 → 陪伴 */
function resolveEarlyEduTabText() {
  try {
    const raw = wx.getStorageSync('xz_current_baby')
    if (!raw) {
      return '早教'
    }
    const baby = JSON.parse(String(raw))
    if (baby.birthDate) {
      return '早教'
    }
    if (baby.profileMode === 'due' || baby.expectedDate) {
      return '陪伴'
    }
    return '早教'
  } catch (e) {
    return '早教'
  }
}

function buildTabBarList() {
  const earlyEduText = resolveEarlyEduTabText()
  return TAB_BAR_TEMPLATE.map((item) =>
    item.route === 'pages/early-edu/index'
      ? { ...item, text: earlyEduText }
      : item,
  )
}

function getSelectedIndex(list) {
  const pages = getCurrentPages()
  const current = pages[pages.length - 1]
  const route = current && current.route
  const index = list.findIndex((item) => item.route === route)
  return index >= 0 ? index : 0
}

Component({
  data: {
    selected: 0,
    list: buildTabBarList(),
    accentColor: resolveAccentColor(),
  },
  lifetimes: {
    attached() {
      this.applyProfileLabels()
    },
  },
  pageLifetimes: {
    show() {
      this.applyProfileLabels()
    },
  },
  methods: {
    applyProfileLabels() {
      const list = buildTabBarList()
      this.setData({
        list,
        selected: getSelectedIndex(list),
        accentColor: resolveAccentColor(),
      })
    },
    syncSelected() {
      const list = this.data.list || buildTabBarList()
      this.setData({
        selected: getSelectedIndex(list),
      })
    },
    switchTab(event) {
      const index = Number(event.currentTarget.dataset.index)
      const item = (this.data.list || buildTabBarList())[index]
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
