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
│   ├── use-ai-assistant-page.ts
│   └── use-voice-input.ts
├── utils/
│   ├── emergency-keyword.ts
│   ├── history-group.ts
│   └── voice-recorder.ts
├── components/
│   ├── AiHeader.tsx
│   ├── DisclaimerBar.tsx
│   ├── WelcomeBubble.tsx
│   ├── PresetQuestionPanel.tsx
│   ├── MessageList.tsx
│   ├── FivePartAnswerCard.tsx # 通用结构化回答卡片（兼容旧文件名）
│   ├── EmergencyCard.tsx
│   ├── ChatInputBar.tsx
│   └── VoiceRecordOverlay.tsx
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
- 历史记录：独立页面展示今天/昨天/更早分组，支持点击进入与左滑删除；点击会话经 `switchTab` 回到 AI Tab（`navigateToAiSession` + 本地意图存储），因 AI 助手为 Tab 页不可 `navigateTo`。
- 语音输入：按住底部麦克风说话，松开后上传录音并由**服务端**转写为文字，再走与文本相同的安全围栏与流式问答。**个人小程序可用，无需微信同声传译插件。**

## 语音输入配置

1. 小程序端仅需 `scope.record` 权限（已在 `app.config.ts` 声明）。
2. 服务端配置 OpenAI 兼容 Whisper 接口（`.env`）：
   - `SPEECH_TO_TEXT_API_KEY` — 必填
   - `SPEECH_TO_TEXT_BASE_URL` — 默认 `https://api.openai.com/v1`；国内可用 [硅基流动](https://siliconflow.cn) 等：`https://api.siliconflow.cn/v1`
   - `SPEECH_TO_TEXT_MODEL` — 默认 `whisper-1`
3. 接口：`POST /api/ai/speech-to-text`（multipart 字段 `file`）。
4. 请用**真机**测试录音；开发者工具对麦克风支持有限。

## 测试

```bash
cd client && npm run test
```

覆盖重点：紧急词预检、历史分组、通用结构化回答 UI 数据适配、游客态拦截状态。
