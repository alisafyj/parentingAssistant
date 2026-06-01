# post-login-bootstrap

## 说明

登录成功或欢迎页已登录回访后的统一会话引导，与 `resolveCurrentBaby` 共用宝宝列表解析规则。

## 接口

| 函数 | 说明 |
|------|------|
| `postLoginBootstrap(currentBaby?)` | 返回 `route`、`resolved`、`listFetchFailed` |
| `toastBabyFallbackIfNeeded(resolved)` | 本地 babyId 失效且自动切换时 Toast |

## 路由结果

| 条件 | `route` |
|------|---------|
| `listBabies` 非空 | `/pages/index/index` |
| 列表为空 | `/pages/baby/create/index` |
| 请求失败 | `/pages/index/index`（`listFetchFailed: true`） |

调用方应在 `resolved` 存在时同步 `AppContext.setCurrentBaby`，保证 React 与本地存储一致。
