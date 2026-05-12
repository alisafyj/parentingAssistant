# NutUI Taro React 3.x 工程与编码约定（补充）

官方细项以 [Button 文档](https://nutui.jd.com/taro/react/3x/#/zh-CN/component/button) 及同站各组件页为准；本文只固化与「按文档开发」强相关的原则，避免与官网重复冗长。

## 包与导入

- UI 组件包名应为 **`@nutui/nutui-react-taro`**（Taro 场景），不要与纯 H5 的 `@nutui/nutui-react` 混用。
- 从文档复制/核对导入路径，例如文档给出的 `Button` 引入方式；图标类若文档要求单独包（如 `@nutui/icons-react-taro`），按文档安装与引入。
- 组件在 JSX 中的标签名、子组件名（如文档若出现 `Button.Group` 等）一律以 **当前版本文档** 为准。

## 工程配置

- **按需引入、样式编译、主题变量覆盖**：严格按 NutUI Taro 官方「快速上手 / 主题定制」中与当前构建器（Webpack / Vite）匹配的章节配置；不要凭记忆手写未在文档出现的 loader 规则。
- **Sass 变量**：仅使用文档列出的变量名与作用域；自定义主题时优先文档推荐的 `additionalData` 或等价方式注入。

## 跨端与小程序

- 平台差异、条件编译、样式单位（如 rpx）以 **Taro 官方文档 + NutUI 组件页「注意事项」** 为准。
- 需要 `open-type`、原生行为或与微信能力深度绑定时，先查 NutUI 是否封装；若文档说明需使用原生节点或 `openType` 透传，按文档属性名书写。

## 质量检查（自检清单）

- [ ] 该组件的官方示例能否在最小页面中跑通；Props 是否与类型表一一对应。
- [ ] 未在文档出现的 Prop / 事件名是否被误用（常见于从其它 UI 库迁移）。
- [ ] 样式是否依赖文档未列出的内部 class；若需定制，优先文档提供的变量或 `className` 约定。

## 文档 URL 模式

组件页路径一般为：`https://nutui.jd.com/taro/react/3x/#/zh-CN/component/{组件名小写连字符}`  
将 `{组件名小写连字符}` 替换为文档中的路由名（如 `button`、`cell`），避免猜测未存在的路由。
