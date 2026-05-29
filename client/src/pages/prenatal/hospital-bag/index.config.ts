/**
 * 待产包清单页配置：自定义顶栏以支持返回按钮。
 */
export default definePageConfig({
  navigationStyle: 'custom',
  navigationBarTitleText: '待产包清单',
  /** 列表由页面内唯一 ScrollView 滚动，避免与页面级滚动叠加出现双滚动条 */
  disableScroll: true,
})
