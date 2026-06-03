# 亲子陪伴页面模块

## 模块说明

亲子陪伴页承载胎教、出生后早教与亲子游戏三类场景，并按宝宝档案模式分流：

| 模式 | Tab1 | Tab2 | Tab3 |
| ---- | ---- | ---- | ---- |
| **已出生** | 本周计划（可加入/玩过啦） | 游戏库 | 我的计划 |
| **预产期** | 本周胎教（仅显示本周有内容的分类 + 只读） | 新生儿预习（只浏览） | — |

预产期与已出生数据在 `use-early-edu-page` 中隔离：`babyId` 变更或 `baby-profile-changed` 时清空周计划/游戏库/我的计划，避免多宝宝串数据。

## 本周计划 ↔ 我的计划（联动说明）

| 概念 | 说明 |
| ---- | ---- |
| **本周计划** | 后端按宝宝当前周龄生成当周 7 天排期（`Plan`，`planType=WEEKLY`，默认 `status=planned`）。Tab1 展示「今天主推 + 本周其余推荐」。 |
| **加入我的计划** | 用户在本周计划卡片点「＋」或详情浮层点「加入我的计划」，调用 `POST /education/plans/:id/join`，状态 `planned → joined`。 |
| **我的计划** | Tab3 按所选日期查询 `GET /education/my-plan`，只展示该日 `joined` / `interacted` 的条目（即已加入或已打卡的计划）。 |
| **我们玩过啦** | 对已加入计划调用 `POST /education/plans/:id/interact`，状态变为 `interacted`，可填写简要反馈；与「收藏」无关。 |
| **游戏库** | 全量浏览已发布游戏；仅当该游戏出现在当周 `weeklyPlan.plans` 中时，详情浮层才显示「加入/玩过」按钮。 |
| **首页游戏卡** | `gameCard.id` 为 **游戏 id**（`gameId`），点击跳转游戏库 Tab 并自动打开对应详情浮层。 |

```mermaid
flowchart LR
  A[本周计划 planned] -->|加入| B[joined]
  B -->|我的计划 Tab 可见| C[我的计划列表]
  B -->|我们玩过啦| D[interacted]
  E[游戏库收藏] -.本地 Storage.-> F[☆/★ 标记]
```

## 亲子游戏收藏（本机）

- 工具：`client/src/utils/education-game-favorites.ts` + `hooks/use-education-game-favorites.ts`
- 存储键：`xz_education_game_favorites_v1`，按 `babyId` 分组（微信 `Storage`，不同步服务端）
- **非**「我的计划」、**非**打卡，换机不同步
- **用户入口**：早教 → 游戏库 → 顶部「我的收藏」；游戏库/详情 ☆/★；**我的 → 游戏收藏**（跳转游戏库 Tab）
- 游戏库卡片点 ☆/★ 切换；详情浮层「收藏」同步读写
- 已加入计划的游戏在列表中也会显示为已收藏样式（`joinedGameIds` 合并展示）

## 目录结构

```text
pages/early-edu/
├── index.tsx
├── index.module.scss
├── constants.ts          # getEarlyEduTabs(profileMode)
├── types.ts
├── hooks/use-early-edu-page.ts
├── utils/
│   ├── age-range.ts
│   └── week-calendar.ts
└── components/
    ├── EarlyEduTabs.tsx
    ├── weekly-plan/WeeklyPlanTab.tsx
    ├── weekly-plan/PrenatalEduWeeklySection.tsx
    ├── game-library/GameLibraryTab.tsx
    ├── my-plan/MyPlanTab.tsx
    └── shared/
        ├── GamePlanCard.tsx
        ├── GameDetailSheet.tsx
        └── PlayedFeedbackModal.tsx
```

## 接口

| 接口 | 预产期行为 |
| ---- | ---------- |
| `GET /education/weekly-plan` | `mode=due` + `prenatalPlan`（孕 **1–40** 周，含 `theme`/`type`） |
| `GET /prenatal/edu-activities/:code` | 胎教详情（详情页仅传 `code`） |
| 首页 `prenatalEduSummary` | 与 Tab1 同源 `theme`，入口跳早教 Tab1 |
| `GET /education/games?babyId=` | `mode=due`，`previewNotice`，默认 0–3 月 |
| `GET /education/my-plan` | `items=[]` + `emptyState` |
| `POST plans/:id/join|leave|interact` | 400 禁止写入 |

## Phase C：胎教封面与胎教收藏

- 活动列表/详情展示 `coverImage`（按类型 `cover-{type}.png`，见 `client/src/assets/content/prenatal/edu/`）
- 胎教收藏：`utils/prenatal-edu-favorites.ts`，按宝宝存 Storage，非打卡、不同步服务端
- 列表顶部「我的收藏」；卡片与详情页 ☆/★ 切换

```bash
node server/scripts/copy-prenatal-edu-covers.mjs
node server/scripts/generate-prenatal-early-edu.mjs
```

## 测试

```bash
cd client && npm run test
```
