# 护理内容域（care）

## 说明

照护专题内容库，供成长页「照护指南」、首页「本周照护提示」、FAQ 与 AI 上下文引用。

## 目录

- `care-content.service.ts` — 读取 `server/content/care/care-topics.phase1.json`
- `care.service.ts` — 列表、详情、本周推荐
- `care.controller.ts` — `GET /api/care/topics` 等（`@Public` 游客可读）

## 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/care/topics` | `audience`、`category?`、`babyId?`、`weekNumber?`、`pregnancyWeek?` |
| GET | `/care/topics/weekly-picks` | 本周推荐 1–3 条 |
| GET | `/care/topics/:code` | 详情（含关联早教游戏 id） |

## 内容包

- 路径：`server/content/care/care-topics.phase1.json`
- 生成：`npx ts-node scripts/generate-care-topics-json.ts`
- 规模：baby ≥20、maternal ≥16

## 关联

- 首页：`HomeService.buildWeeklyTip`、`faqCard` → `care_topic`
- AI：`SendAiMessageDto.careTopicCode` + `AiPromptService` 注入专题上下文
