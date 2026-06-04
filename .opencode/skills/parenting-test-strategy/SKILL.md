---
name: parenting-test-strategy
description: 小周育儿测试策略、Vitest/Jest/Supertest、冒烟/E2E、核心链路回归。Use when adding tests, changing critical flows, or preparing release validation for client/server.
---

# 小周育儿测试策略

## 触发场景

- 修改登录、建档、首页、AI、早教、健康日程、报告/导出/提醒等核心链路。
- 新增接口、DTO、实体、服务、Hook、页面状态机。
- 发布前做回归计划或冒烟清单。

## 测试分层

- 后端单测：Service、工具函数、紧急词、安全围栏、周龄计算。
- 后端 E2E：Controller、Guard、Pipe、统一响应、异常、数据库集成。
- 前端单测：Hooks、utils、service adapter、关键组件状态。
- 冒烟/E2E：登录 → 建档 → 首页 → 成长/AI/早教/我的 → 转出生。

## 核心回归清单

- born/due 两种宝宝模式。
- 无宝宝、有宝宝、多宝宝、游客。
- currentBaby 缓存失效与刷新。
- AI 普通问答、紧急词、孕期紧急词。
- 早教加入计划、打卡/互动、首页待办刷新。
- 健康日程生成、完成、跳过、延期。
- 报告/导出任务创建与状态查询。

## 原则

- 不在单测里调用真实外部 AI、TOS、微信接口。
- 涉及时间的测试固定系统时间。
- 涉及数据库的 E2E 明确测试环境与清理策略。
