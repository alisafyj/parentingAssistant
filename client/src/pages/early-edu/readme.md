# 早教页面模块

## 模块说明

早教页承载三类场景，并按宝宝档案模式分流：

| 模式 | Tab1 | Tab2 | Tab3 |
| ---- | ---- | ---- | ---- |
| **已出生** | 本周计划（可加入/玩过啦） | 游戏库 | 我的计划 |
| **预产期** | 本周胎教（只读） | 出生后预习（只浏览） | 我的计划（空态引导） |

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
| `GET /education/weekly-plan` | `mode=due` + `prenatalPlan`（孕 **28–40** 周读 `prenatal-early-edu.by-week.json`） |
| `GET /education/games?babyId=` | `mode=due`，`previewNotice`，默认 0–3 月 |
| `GET /education/my-plan` | `items=[]` + `emptyState` |
| `POST plans/:id/join|leave|interact` | 400 禁止写入 |

## 测试

```bash
cd client && npm run test
```
