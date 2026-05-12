---
name: nutui-taro-react-weapp
description: 在基于 Taro + React 的微信小程序（及同栈多端）里，按 NutUI Taro React 3.x 官方文档实现 UI；以 Button 组件文档的结构与 API 约定为规范模板，禁止臆造 Props、事件名或样式变量。适用于用户提到微信小程序、Taro、NutUI、@nutui/nutui-react-taro、京东风格移动端组件、或要在小程序里写页面与组件时。
---

# NutUI Taro React 小程序 UI 规范

## 必读文档与版本

- 规范真源（示例入口，其它组件在同站替换路径末段组件名）：[NutUI Taro React 3.x — Button](https://nutui.jd.com/taro/react/3x/#/zh-CN/component/button)
- 实现前打开目标组件的该站页面，核对 **引入方式、Props、事件、样式变量、示例代码**；若与项目依赖版本不一致，以 `package.json` / lockfile 中 `@nutui/nutui-react-taro` 实际版本为准，并查阅对应版本的同路径文档（如有差异）。

## 执行流程

1. 确认栈为 **Taro + React**，UI 使用 **NutUI Taro React**（非 H5 独立版、非 Vue）。
2. 在官方文档站定位到 **Taro / React / 3.x / 中文 / 目标组件**，读完该页的 API 表与注意事项再写代码。
3. 仅使用文档中出现的组件名、Props、事件与主题变量名；需要其它组件时，按同站 `component/组件名` 路径单独查阅，不搬运其它 UI 库的 API。
4. 优先采用文档中的 **按需引入** 与 **主题 / 国际化（ConfigProvider）** 写法；样式单位与多端差异遵循 Taro 与 NutUI 文档说明，不混用未文档化的 hack。
5. 输出或修改代码后，自查：导入路径、组件标签名、Props 类型与默认值是否与文档一致。

## 何时阅读扩展参考

涉及 **工程配置（babel / vite 或 webpack、Sass 主题变量、按需加载）**、**与原生小程序组件混用**、**常见踩坑清单** 时，阅读 [references/taro-nutui-react-3x.md](references/taro-nutui-react-3x.md)。

## 资源目录说明

- `references/`：配置与约定补充，按需加载。
- 本技能未附带可执行脚本或复制用资源模板；不需要 `scripts/`、`assets/` 时保持省略即可。
