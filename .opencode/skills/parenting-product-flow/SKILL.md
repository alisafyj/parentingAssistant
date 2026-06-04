---
name: parenting-product-flow
description: 小周育儿 PRD、用户故事、验收标准、EP/流程图拆解。Use when planning features, writing todos, mapping user journeys, interpreting docs/01-prd.md, docs/02-development-todo.md, or producing EP diagrams.
---

# 小周育儿产品流程与 EP 拆解

## 触发场景

- 用户提出“实现某功能”“梳理流程”“画 EP 图”“评估进展”。
- 需求涉及登录、建档、首页、成长、AI、早教、健康日程、报告、提醒、转出生。

## 工作流

1. 先读 `docs/01-prd.md`、`docs/02-development-todo.md` 与相关模块 readme。
2. 再读 `mermaid/` 中对应流程图。
3. 输出用户故事：角色 → 目标 → 场景 → 成功标准。
4. 拆验收标准：Given / When / Then。
5. 拆任务：前端、后端、数据、测试、文档、冒烟。
6. 若发现图/文档/代码冲突，先说明冲突并请求确认。

## EP 图建议节点

- 欢迎页 / 登录 / 游客模式
- Post-Login Bootstrap
- 宝宝列表 / currentBaby 解析
- 创建宝宝档案：born / due
- 首页 Dashboard
- 成长记录
- AI 助手
- 早教陪伴
- 健康日程
- 我的 / 档案 / 提醒 / 导出 / 报告
- due → born 转出生向导
- 内容导入 / 内容库
