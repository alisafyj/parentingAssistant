# 成长页模块

## 目录结构

```
pages/growth/
├── index.tsx                 # 页面容器（<120 行）
├── index.module.scss         # 页面样式
├── index.config.ts           # 小程序页面配置
├── types.ts                  # 局部类型
├── constants.ts              # 资源路径、Tab、指标常量
├── hooks/
│   └── use-growth-page.ts    # 数据加载、离线队列、表单与弹窗
├── utils/
│   ├── date.ts               # 日期时间纯函数
│   ├── icon.ts               # 图标路径解析
│   ├── form-factory.ts       # 表单初始值
│   ├── chart.ts              # 曲线坐标计算
│   └── sample-dashboard.ts   # 游客示例数据
└── components/
    ├── growth-presentational.tsx
    ├── FeedingTab.tsx
    ├── SleepTab.tsx
    ├── GrowthMetricTab.tsx
    ├── GrowthRecordModal.tsx
    ├── SleepTimerOverlay.tsx
    └── growth-form-fields.tsx
```

## 核心逻辑

- `useGrowthPage`：对齐 mermaid「睡眠记录写入与今日聚合更新」流程，负责 dashboard 拉取、记录提交、离线队列同步。
- **喂养 V1.1**：双入口（记录本次 / 补录历史）、母乳亲喂/瓶喂子模式，详见 [`docs/feeding-module-design.md`](../../../docs/feeding-module-design.md)。
- `utils/feeding-submit.ts`：喂养表单校验与 API 载荷构建。
- 子 Tab 组件只接收 props，不直接请求 API（笨组件原则）。
- 纯函数置于 `utils/`，配套 `*.spec.ts` 单元测试。

## 测试

```bash
cd client && npm run test
```

覆盖：`date`、`icon`、`form-factory`、`feeding-submit`、`chart`、`constants`。
