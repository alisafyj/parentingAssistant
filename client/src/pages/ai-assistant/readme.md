# AI 助手页面模块

## 模块说明

AI 助手页承载「循证育儿问答」主链路，P0 对齐 `docs/02-development-todo.md` 的 AI-D / AI-F / AI-H 决策。页面必须固定顶部和底部输入栏，中间消息区独立滚动；AI 回复按通用结构化分段卡片展示。

## 目录结构

```text
pages/ai-assistant/
├── index.tsx
├── index.module.scss
├── index.config.ts
├── readme.md
├── constants.ts
├── types.ts
├── hooks/
│   └── use-ai-assistant-page.ts
├── utils/
│   ├── emergency-keyword.ts
│   └── history-group.ts
├── components/
│   ├── AiHeader.tsx
│   ├── DisclaimerBar.tsx
│   ├── WelcomeBubble.tsx
│   ├── PresetQuestionPanel.tsx
│   ├── MessageList.tsx
│   ├── FivePartAnswerCard.tsx # 通用结构化回答卡片（兼容旧文件名）
│   ├── EmergencyCard.tsx
│   └── ChatInputBar.tsx
└── history/
    ├── index.tsx
    ├── index.module.scss
    └── index.config.ts
```

## 核心逻辑

- 冷启动：展示宝宝周龄欢迎语、免责声明、预设问题分类和底部输入栏。
- 游客态：仅可浏览欢迎语和预设问题；点击问题、输入框或历史入口时弹出登录引导。
- 发送消息：前端先做紧急词预检，未命中才调用 `POST /api/ai/sessions/:id/messages/stream`。
- AI 回复：根据后端 `answerType + sections` 渲染通用结构化卡片，并兼容旧五段式历史消息。
- 追问按钮：每条 AI 回复底部展示 1-2 个追问按钮，点击后直接发送。
- 紧急卡片：命中安全围栏时全屏展示红色就医提示，并提供拨打电话入口。
- 历史记录：独立页面展示今天/昨天/更早分组，支持点击进入与左滑删除。

## 测试

```bash
cd client && npm run test
```

覆盖重点：紧急词预检、历史分组、通用结构化回答 UI 数据适配、游客态拦截状态。
