# AI 助手服务端模块

## 模块说明

`AiModule` 负责 AI 会话、消息历史、安全围栏和 DeepSeek 服务端调用。模块实现必须对齐 `mermaid/AI助手会话与安全围栏流程.mermaid`，其中后端安全围栏是最终兜底：命中紧急症状时不调用 DeepSeek，也不生成 AI 内容。

## 目录结构

```text
ai/
├── dto/                         # HTTP 入参与响应 DTO
├── entities/                    # AISession / AIMessage
├── enums/                       # 会话状态、消息角色、安全标记
├── interfaces/                  # DeepSeek 结构、通用结构化回答结构
├── providers/                   # DeepSeekProvider 等外部服务封装
├── utils/                       # 纯函数与单测
├── ai.controller.ts
├── ai.service.ts
├── ai-safety.service.ts
├── ai-prompt.service.ts
└── ai.module.ts
```

## 核心逻辑

- 会话管理：`POST /api/ai/sessions` 新建会话；历史列表、详情和删除均需要登录。
- 消息发送：保存用户消息前先做后端安全围栏检查，未命中才构造 Prompt 并调用 DeepSeek。
- 安全围栏：育儿期和预产期紧急词都需要覆盖，命中后返回 `flag=emergency` 的结构化响应。
- 通用结构化回答：后端返回 `answerType + sections + followUps`，根据症状、建议、方法、知识类问题动态生成分段标题。
- 会话断开：会话 24 小时无新消息后切断上下文，后续提问按新上下文处理。

## 环境变量

```bash
DEEPSEEK_API_KEY=服务端环境变量，不写入代码或文档
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-chat
AI_EMERGENCY_PHONE=120

# 语音转文字（OpenAI 兼容 Whisper；个人小程序 AI 语音输入）
SPEECH_TO_TEXT_API_KEY=
SPEECH_TO_TEXT_BASE_URL=https://api.openai.com/v1
SPEECH_TO_TEXT_MODEL=whisper-1
```

## 测试

```bash
cd server && npm test -- --testPathPattern=ai
```

覆盖重点：安全词命中、通用 sections Prompt/解析、DeepSeek Provider 错误映射、会话 24 小时断开、删除权限。
