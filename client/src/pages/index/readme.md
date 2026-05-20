# 首页模块

## 目录结构

```
pages/index/
├── index.tsx
├── constants.ts          # HOME_ASSETS
├── hooks/use-home-page.ts
├── utils/home-ui.ts      # 图标与圆点样式键（含单测）
└── components/
    ├── HomeGuestView.tsx
    ├── WeekNavStrip.tsx
    └── HomeContentCards.tsx
```

## 核心逻辑

- `useHomePage`：拉取 dashboard、周龄切换、里程碑达成、换一句语录。
- 展示组件无 API 调用，通过 props 与回调通信。

## 测试

```bash
cd client && npm run test
```

覆盖：`utils/home-ui.spec.ts`。
