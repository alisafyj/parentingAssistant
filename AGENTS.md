# 小周育儿 / parentingAssistant 项目记忆

## 项目定位

- 项目名：小周育儿（parentingAssistant）。
- 产品形态：微信小程序 / Taro 多端前端 + NestJS 后端。
- 核心用户：0–1 岁宝宝家庭、孕晚期/预产期家庭、祖辈或协同照护者。
- 核心价值：以宝宝周龄 / 孕周为主线，提供首页行动建议、成长记录、AI 育儿问答、早教陪伴、健康日程、报告导出与提醒。

## 仓库结构与技术栈

- `client/`：Taro 4 + React 18 + TypeScript + NutUI React Taro + Sass + Vitest。
- `server/`：NestJS 10 + TypeScript + TypeORM + PostgreSQL + Redis + Bull + JWT / Passport + Jest / Supertest。
- `docs/`：PRD、开发看板、模块流程、验收清单。
- `mermaid/`：业务流程、数据流、ER 与架构图，视为业务图真源。
- `.cursor/skills/`：已有项目技能，OpenCode 通过 `opencode.json` 同步加载。
- `.opencode/skills/`：OpenCode 专用项目技能。

## 事实源优先级

1. `mermaid/` 中相关 `.mermaid` 图。
2. `docs/01-prd.md`、`docs/02-development-todo.md`。
3. 各页面 / 模块 `readme.md`。
4. 现有代码实现。
5. 口头新需求。若新需求与上述来源冲突，先向用户确认是改图/文档还是改实现。

## 核心业务规则

- 周龄：出生当天为第 0 周第 0 天，满 7 天进入第 1 周；以后端服务器时间为准。
- 模式：`born` 已出生与 `due` 预产期模式必须保持跨首页、成长、AI、早教、我的一致。
- due → born：必须通过明确的登记出生日期 / 转出生向导，不允许静默切换造成误触。
- AI 安全：紧急词前端预检 + 后端兜底；后端命中后返回 `flag: "emergency"`，不调用/不展示模型生成内容。
- 医疗边界：不输出诊断结论；用药、疾病、症状建议必须谨慎，并附“不能替代医生诊断”类免责声明。

## 开发工作流

- 新需求先读相关 `mermaid/`、`docs/`、模块 `readme.md`。
- 涉及业务流程、接口、实体、状态机变更时，先同步图或向用户确认。
- 前端页面优先拆分为页面容器、页面私有组件、业务组件、Hooks、Service。
- 后端按 feature module 组织：controller、service、dto、entities、tests/readme 就近维护。
- 新模块或重要改造后补充模块 `readme.md` 与必要测试。

## 工程注意事项

- 当前不是标准 workspace monorepo；`client/` 与 `server/` 独立安装、构建、测试。
- 包管理器锁文件存在混用：`server/` 有 `pnpm-lock.yaml` 与 `package-lock.json`，`client/` 有 `yarn.lock` 与 `package-lock.json`。未获用户确认前不要删除锁文件或强行统一。
- `package.json` 未声明 `engines` / `packageManager`，涉及 Node 版本与包管理器策略时需先确认。

## 验证策略

- 前端：优先跑 `client` 下 Vitest；页面交互/冒烟可使用浏览器或微信开发者工具流程。
- 后端：优先跑 `server` 下 Jest / Supertest；涉及数据库、Redis、Bull 时确认本地服务与 env。
- 核心链路变更至少覆盖：登录/建档、currentBaby 解析、首页加载、due/born 模式、AI 紧急词、早教计划、健康日程。
