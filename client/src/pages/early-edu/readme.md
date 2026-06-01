# 亲子陪伴页面模块

## 模块说明

亲子陪伴页承载胎教、出生后早教与亲子游戏三类场景，并按宝宝档案模式分流：

| 模式 | Tab1 | Tab2 | Tab3 |
| ---- | ---- | ---- | ---- |
| **已出生** | 本周计划（可加入/玩过啦） | 游戏库 | 我的计划 |
| **预产期** | 本周胎教（仅显示本周有内容的分类 + 只读） | 新生儿预习（只浏览） | — |

预产期与已出生数据在 `use-early-edu-page` 中隔离：`babyId` 变更或 `baby-profile-changed` 时清空周计划/游戏库/我的计划，避免多宝宝串数据。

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

## Phase C：封面与本地收藏

- 活动列表/详情展示 `coverImage`（按类型 `cover-{type}.png`，见 `client/src/assets/content/prenatal/edu/`）
- 收藏：`utils/prenatal-edu-favorites.ts`，按宝宝存 Storage，非打卡、不同步服务端
- 列表顶部「我的收藏」；卡片与详情页 ☆/★ 切换

```bash
node server/scripts/copy-prenatal-edu-covers.mjs
node server/scripts/generate-prenatal-early-edu.mjs
```

## 测试

```bash
cd client && npm run test
```
