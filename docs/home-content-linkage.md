# 首页推荐 ↔ 早教/成长内容链路

## 问题
- FAQ 按钮仅有 `type: exercise | ai`，前端用文案关键词猜跳转，无法对准内容库。
- `gameCard.id` 曾误传 **计划 plan.id**，导致「开始游戏」打不开对应早教游戏详情。
- 为单个 FAQ（排气操）写死浮层，与「游戏库 + 周计划」双轨内容体系脱节。

## 目标
首页所有「去做」类按钮携带 **`targetKind` + 资源 id/code**（或成长 Tab 意图），统一走 `home-navigation` 分发到照护专题 / 早教详情 / 成长记录 / AI。

## 数据约定（后端 dashboard）

| 模块 | 字段 | 说明 |
|------|------|------|
| `faqCard.actions[]` | `targetKind`, `gameId?`, `careTopicCode?`, `sectionAnchor?` | `care_topic` 见 `docs/care-module-prd.md` |
| `careWeeklyTip` | `code`, `title`, `summary` | 首页「本周照护提示」卡片（P0） |
| `gameCard` | `id` | **必须为 `game.id`**，禁止传 plan.id |
| `todayActions[]`（game） | `gameId?` | 来自当日计划的 `plan.gameId` |

## FAQ 与内容映射（静态配置 → 内容库 code）

| FAQ 场景 | 按钮 | target |
|----------|------|--------|
| 胀气 | 试试排气操 | `care_topic` → `care_baby_gas_relief`（肠胀气专题，含排气操章节；见 `docs/care-module-prd.md` §3.4） |
| 睡眠 | 看看安睡技巧 | `growth_sleep` |
| 喂养 | 记录喂养 | `growth_feeding` |

后续可改为按周龄从内容服务动态推荐，但需保留 `targetKind` 协议。

## 前端跳转
- `care_topic` + `careTopicCode` → 照护专题详情页（可选 `sectionAnchor`）
- `education_game` + `gameId` → 早教 Tab 游戏库 + `openGameId` 打开详情
- `growth_*` → 成长 Tab / 睡眠模式页
- `ai` → AI 助手带上下文
