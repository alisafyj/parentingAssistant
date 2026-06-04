/**
 * 微信原生 custom-tab-bar。
 *
 * 点击时立即 updateSelected；pageLifetimes.show 不再用旧路由覆盖高亮。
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

function getSelectedIndexFromRoute(list) {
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
      this.refreshTabBarList()
      this.syncSelectedFromRoute()
    },
  },
  pageLifetimes: {
    show() {
      this.refreshTabBarList()
      // 用户点击切换后，优先用点击目标索引，避免路由尚未更新时把高亮打回旧 Tab
      if (typeof this._pendingSelected === 'number') {
        this.updateSelected(this._pendingSelected)
        return
      }
      this.syncSelectedFromRoute()
    },
  },
  methods: {
    refreshTabBarList() {
      this.setData({
        list: buildTabBarList(),
        accentColor: resolveAccentColor(),
      })
    },
    syncSelectedFromRoute() {
      const list = this.data.list || buildTabBarList()
      this.setData({
        selected: getSelectedIndexFromRoute(list),
      })
    },
    updateSelected(index) {
      const safeIndex = Number(index)
      if (Number.isNaN(safeIndex) || safeIndex < 0) {
        return
      }
      if (this.data.selected === safeIndex) {
        return
      }
      this.setData({ selected: safeIndex })
    },
    applyProfileLabels() {
      this.refreshTabBarList()
      if (typeof this._pendingSelected === 'number') {
        this.updateSelected(this._pendingSelected)
      } else {
        this.syncSelectedFromRoute()
      }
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

      this._pendingSelected = index
      this.updateSelected(index)

      wx.switchTab({
        url: item.pagePath,
        success: () => {
          this.updateSelected(index)
        },
        fail: () => {
          this._pendingSelected = null
          this.syncSelectedFromRoute()
        },
        complete: () => {
          const self = this
          setTimeout(() => {
            self._pendingSelected = null
          }, 300)
        },
      })
    },
  },
})
