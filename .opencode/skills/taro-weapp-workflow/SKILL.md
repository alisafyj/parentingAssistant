---
name: taro-weapp-workflow
description: Taro React 微信小程序页面、路由、生命周期、登录、缓存、订阅消息、NutUI 适配。Use when editing client/src pages/components/hooks/services or debugging weapp/H5 behavior.
---

# Taro 微信小程序工作流

## 触发场景

- 修改 `client/src/pages`、`client/src/components`、`client/src/hooks`、`client/src/services`。
- 处理微信登录、页面跳转、Tab、缓存、订阅消息、weapp/H5 差异。

## 规则

1. 先检查 `client/src/app.config.ts` 与目标页面 readme。
2. UI 优先使用 NutUI Taro React；组件 API 必须查官方文档或项目已有用法，不臆造 props。
3. 页面主文件避免膨胀，复杂 UI 拆到 `components/`，业务逻辑拆到 hooks/services。
4. 所有跨页模式依赖 `currentBaby` / `profileMode` 时，必须考虑 born/due 两类状态。
5. 小程序缓存写入必须考虑失效与强刷新，尤其是转出生、建档、打卡、加入计划。
6. 视觉与交互需适配家庭用户：按钮足够大、文案直白、错误和空状态友好。

## 验证

- 优先运行 `client` 下测试。
- 页面改动后至少列出微信小程序冒烟路径。
- 涉及 H5 时用浏览器测试核心交互。
