# 欢迎页（登录 / 游客入口）

## 模块说明

价值传递页：协议勾选、微信隐私、手机号一键登录、游客进入首页。登录成功或已登录冷启动时，通过 `postLoginBootstrap` 按服务端宝宝列表分流，避免老用户误入创建页。

## 目录结构

```
welcome/
├── index.tsx              # 页面 UI
├── hooks/
│   └── use-welcome-login.ts  # 登录、游客、欢迎页已登录自检
├── components/            # 协议半屏
└── readme.md
```

## 核心逻辑

1. **微信登录**：`Taro.login` + `loginWithWeChat` → `postLoginBootstrap` → `reLaunch` 首页或创建页。
2. **已登录回访**：`useDidShow` 检测有效 Token 且非游客 → 同上 bootstrap（PRD 2.1.3）。
3. **游客**：`enterGuestMode` → 首页示例内容。

## 依赖

| 模块 | 用途 |
|------|------|
| `utils/post-login-bootstrap.ts` | 列表拉取 + 路由决策 |
| `utils/resolve-current-baby.ts` | 当前宝宝解析规则 |
| `context/AppContext` | `loginWithWeChat`、`setCurrentBaby` |

## 产品规则（与 PRD 2.1.2 一致）

- 有宝宝 → 首页；无宝宝 → 创建页；列表失败 → 首页兜底。
- 不以本地是否缓存 `currentBaby` 作为唯一判据。
