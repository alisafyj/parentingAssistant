# 早教页面模块

## 模块说明

早教页承载三类场景：本周计划、游戏库、我的计划。P0 决策以 `docs/02-development-todo.md` 的 D-01～D-08 为准。

## 目录结构

```text
pages/early-edu/
├── index.tsx
├── index.module.scss
├── constants.ts
├── types.ts
├── hooks/use-early-edu-page.ts
├── utils/
│   ├── age-range.ts
│   └── plan-status-ui.ts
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

## 核心逻辑

- 本周计划：登录用户调用 `GET /education/weekly-plan`，游客展示登录引导。
- 游戏库：游客可浏览，月龄 + 能力单选 + 搜索。
- 我的计划：展示 `joined/interacted` 状态的当日清单。
- 写操作：加入计划、取消加入（`joined`→`planned`）、玩过啦均走登录态接口；游客弹登录引导。
- 我的计划：日历条可切换日期，选中项高亮展示「周一」等中文星期。

## 测试

```bash
cd client && npm run test
```

覆盖：`age-range`、`plan-status-ui`。
