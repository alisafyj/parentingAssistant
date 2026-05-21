export default definePageConfig({
  navigationStyle: 'custom',
  navigationBarTitleText: '首页',
  enablePullDownRefresh: true,
  /** 禁用页面级滚动，顶栏与周龄条固定，内容由 ScrollView 滚动 */
  disableScroll: true,
  backgroundColor: '#fff8f5',
})
