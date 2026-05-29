# 预产期模式实施方案与开发 Todo

| 属性 | 说明 |
| ---- | ---- |
| 文档版本 | V1.0 |
| 日期 | 2026-05-29 |
| 关联需求 | `docs/due-date-mode-requirements.md` |
| 目标 | 恢复并完善预产期模式，从建档到出生转场形成闭环 |

---

## 1. 已确认产品决策

1. 预产期转出生后，`expectedDate` 保留为历史字段；周龄、月龄和出生后内容匹配只使用 `birthDate`。
2. 第一版支持待产包清单，提供可勾选、可持久化能力。
3. 孕期内容覆盖孕 1–40 周。
4. 预产期超过 7 天后，首页提示升级，但不做医学判断。
5. 已出生切回预产期：无出生后记录可允许；有喂养、睡眠、成长、早教记录时禁止或二次强确认。
6. 孕期内容需要来源标注，使用公开权威资料改写口径。

---

## 2. 总体实施策略

### 2.1 分层原则

- **数据层**：保留现有 `babies.expected_date`，新增孕期内容与待产包清单数据结构。
- **服务层**：统一封装预产期计算，避免各模块自行计算倒计时和孕周。
- **接口层**：出生后与预产期共用入口，响应中用 `mode` 区分。
- **前端层**：保留现有页面风格，用预产期专属空态和 dashboard 替换报错。
- **内容层**：孕期 1–40 周内容先走 JSON 内容包，后续再考虑后台运营化。

### 2.2 推荐迭代顺序

1. 先补 mermaid 流程图，固化预产期分支。
2. 补后端日期工具、类型、内容包和首页预产期 dashboard。
3. 补前端 `CurrentBabyState` 与首页预产期 UI。
4. 补早教、成长、辅食的预产期空态。
5. 补待产包清单。
6. 补转出生闭环和已出生切回预产期保护。
7. 补测试、冒烟文档和内容来源说明。

---

## 3. 架构设计

### 3.1 模式统一模型

建议服务端和前端统一使用：

```ts
type BabyProfileMode = 'born' | 'due'
```

模式判定：

- `birthDate` 有值：`born`
- `birthDate` 为空且 `expectedDate` 有值：`due`
- 其他组合：后端拒绝保存

### 3.2 预产期计算工具

新增后端工具：

`server/src/common/utils/due-date.util.ts`

建议输出：

```ts
interface DueDateStatus {
  expectedDate: string
  daysUntilDue: number
  overdueDays: number
  pregnancyWeek: number | null
  pregnancyDayInWeek: number | null
  isDueToday: boolean
  isOverdue: boolean
  isOverdueWarning: boolean
}
```

规则：

- `daysUntilDue = expectedDate - today`
- `overdueDays = max(0, -daysUntilDue)`
- `isOverdueWarning = overdueDays > 7`
- `pregnancyWeek = 40 - ceil(daysUntilDue / 7)`，限制在 `1–40`
- 若 `expectedDate` 超过今天 40 周以上，`pregnancyWeek=null`

前端不要重复推导核心口径，只消费后端字段。

---

## 4. 数据与内容设计

### 4.1 孕期 1–40 周内容包

新增文件：

`server/content/prenatal/prenatal-weeks.1-40.json`

结构：

```json
{
  "version": "prenatal-phase1",
  "contentVersion": "prenatal-1-40",
  "items": [
    {
      "pregnancyWeek": 1,
      "babyChange": "本周更多是孕期准备与确认阶段，宝宝还处在非常早期的变化中。",
      "motherChange": "你可能暂时没有明显感觉，也可能开始关注月经推迟等信号。",
      "prepareTask": "记录末次月经和检测结果，准备后续与医生沟通。",
      "safetyTip": "如有明显腹痛或大量出血，请及时就医。",
      "sourceName": "ACOG / NHS / WHO 公开资料改写",
      "reviewStatus": "approved",
      "sortOrder": 10
    }
  ]
}
```

说明：

- 覆盖孕 1–40 周。
- 每周至少包含宝宝变化、妈妈变化、待产准备、安全提示、来源。
- 文案必须保持科普口径，不写诊断结论。
- 孕晚期可加入待产包与入院准备提示。

### 4.2 待产包清单

第一版建议新增内容包 + 用户勾选记录。

内容包：

`server/content/prenatal/hospital-bag-checklist.json`

分类建议：

- `documents`: 证件资料
- `mom`: 妈妈用品
- `baby`: 宝宝用品
- `feeding`: 喂养用品
- `discharge`: 出院准备

内容项结构：

```json
{
  "code": "hospital_bag_id_card",
  "category": "documents",
  "title": "身份证 / 医保卡",
  "description": "提前放入固定文件袋，产检资料也可一起整理。",
  "recommendedStartWeek": 32,
  "required": true,
  "sourceName": "NHS / ACOG / 国内妇幼公开资料改写",
  "sortOrder": 10
}
```

用户勾选记录建议新增表：

`prenatal_checklist_records`

字段建议：

| 字段 | 说明 |
| ---- | ---- |
| `id` | uuid |
| `baby_id` | 宝宝 ID |
| `user_id` | 操作人 ID |
| `item_code` | 清单项 code |
| `checked` | 是否已准备 |
| `checked_at` | 勾选时间 |
| `note` | 备注 |
| `created_at` / `updated_at` | 时间 |

唯一约束：

- `baby_id + item_code`

---

## 5. 后端方案

### 5.1 Baby 模块

目标：

- 宝宝列表返回统一模式与预产期状态。
- 编辑档案支持安全转场。
- 已出生切回预产期时检查出生后记录。

接口调整：

`GET /api/baby`

补充字段：

```ts
interface BabyListItem {
  profileMode: 'born' | 'due'
  birthDate?: string | null
  expectedDate?: string | null
  daysUntilDue?: number | null
  overdueDays?: number | null
  pregnancyWeek?: number | null
  isOverdueWarning?: boolean
}
```

`PATCH /api/baby/:id`

新增校验：

- 若从 `due` 转 `born`：
  - `birthDate` 必填且不能晚于今天。
  - `expectedDate` 保留，不参与周龄。
  - 清理相关缓存。
- 若从 `born` 转 `due`：
  - 查询是否存在出生后记录。
  - 无记录：允许。
  - 有记录：第一版建议直接拒绝，返回记录类型；如果后续产品选择强确认，再加 `force=true`。

出生后记录检查范围：

- `feeding_records`
- `sleep_records`
- `growth_records`
- `plans`
- `game_logs`
- `baby_milestones`
- `meal_plans`
- `report_records`

### 5.2 Home 模块

当前 `HomeService.getDashboard` 在 `!birthDate` 时直接 400，需要改为分支：

```ts
if (baby.birthDate) {
  return buildBornDashboard(...)
}
return buildDueDashboard(...)
```

新增响应：

```ts
interface DueHomeDashboard {
  mode: 'due'
  baby: {
    id: string
    name: string
    gender: Gender
    expectedDate: string
    daysUntilDue: number
    overdueDays: number
    pregnancyWeek: number | null
    ageLabel: string
    isOverdueWarning: boolean
  }
  dueNav: DueWeekNavItem[]
  prenatalCards: {
    babyChange: PrenatalCard
    motherChange: PrenatalCard
    prepareTask: PrenatalCard
  }
  todayActions: DueTodayAction[]
  birthTransition?: BirthTransitionCard
  hospitalBagSummary: {
    total: number
    checked: number
    progressText: string
  }
  quote: {
    text: string
    remainingRefreshCount: number
  }
}
```

首页逻辑：

- 读取孕期内容包中当前孕周内容。
- 读取待产包进度。
- 预产期当天显示转出生提示。
- 超过预产期 1–7 天：常规提示。
- 超过 7 天：加强提示，引导联系产检医生，不作判断。

### 5.3 Prenatal 内容模块

建议新增轻模块：

`server/src/modules/prenatal`

职责：

- 读取孕周内容包。
- 提供待产包清单和勾选记录。
- 给 Home 模块提供 `buildDueDashboard` 所需数据。

接口建议：

```http
GET /api/prenatal/weeks/:week
GET /api/prenatal/hospital-bag?babyId=xxx
PATCH /api/prenatal/hospital-bag/:itemCode
```

`PATCH` 请求：

```json
{
  "babyId": "uuid",
  "checked": true,
  "note": "放进待产包左侧夹层"
}
```

### 5.4 Education 模块

后端当前 `getWeeklyPlan` 预产期直接 400。建议改为返回可渲染空态：

```ts
interface WeeklyPlanView {
  mode: 'born' | 'due'
  baby: ...
  plans: PlanItemView[]
  emptyState?: {
    title: string
    content: string
    actionText: string
    actionType: 'browse_library'
  }
}
```

预产期模式：

- `plans=[]`
- 不调用 `ensureWeeklyPlans`
- 不生成 `plans` 表数据
- 游戏库接口继续可用
- `joinPlan/interactPlan` 若 plan 不存在自然不可用；如果未来支持收藏，需要单独设计

### 5.5 Growth 模块

成长 dashboard 当前预产期 400。建议前端至少不要暴露错误，后端可返回：

```ts
{
  "mode": "prenatal",
  "baby": {
    "id": "...",
    "name": "...",
    "expectedDate": "...",
    "daysUntilDue": 47
  },
  "emptyState": {
    "title": "出生后开始记录成长",
    "content": "宝宝出生后，你可以在这里记录身高、体重、头围。"
  }
}
```

里程碑树已支持 `mode=prenatal`，保留。

### 5.6 Nutrition 模块

辅食周计划继续不生成，但响应改为前端友好的模式化空态更好：

```ts
{
  "mode": "prenatal",
  "emptyState": {
    "title": "辅食计划出生后再开启",
    "content": "宝宝出生后满 4 个月，再开始制定排敏计划更合适。"
  }
}
```

若暂不改接口，也需要前端捕获 400 文案，展示设计化空态。

### 5.7 AI 模块

补充宝宝上下文：

- 若 `expectedDate` 有值且 `birthDate` 为空，则 prompt 中标记「用户处于预产期模式」。
- 普通孕期问题可回答科普。
- 命中孕期紧急词时继续返回 emergency。

建议扩展孕期紧急词：

- 胸闷气短
- 晕厥
- 剧烈呕吐
- 高血压
- 持续腹痛

---

## 6. 前端方案

### 6.1 全局类型与 currentBaby

修改：

- `client/src/types/user.ts`
- `client/src/api/baby.ts`
- `client/src/utils/resolve-current-baby.ts`

补充字段：

```ts
profileMode?: 'born' | 'due'
birthDate?: string | null
expectedDate?: string | null
daysUntilDue?: number | null
overdueDays?: number | null
pregnancyWeek?: number | null
isOverdueWarning?: boolean
```

### 6.2 首页前端

修改：

- `client/src/api/home.ts`
- `client/src/pages/index/hooks/use-home-page.ts`
- `client/src/pages/index/index.tsx`
- `client/src/pages/index/components/*`

新增组件建议：

```text
pages/index/components/
├── DueHomeView.tsx
├── DueCountdownCard.tsx
├── DueWeekNavStrip.tsx
├── PrenatalCards.tsx
├── HospitalBagSummaryCard.tsx
└── BirthTransitionCard.tsx
```

渲染逻辑：

```tsx
if (dashboard?.mode === 'due') {
  return <DueHomeView dashboard={dashboard} />
}
return <BornHomeView dashboard={dashboard} />
```

交互：

- 点击「更新出生日期」跳转宝宝编辑页，并携带 `intent=updateBirthDate`。
- 点击待产包卡片跳转待产包清单页。
- 点击出生后锁定功能 toast：「宝宝出生后，更新生日即可解锁」。

### 6.3 待产包清单页

新增页面建议：

`client/src/pages/prenatal/hospital-bag/index.tsx`

页面结构：

- 顶部标题：待产包清单
- 进度条：已准备 X / 共 Y 项
- 分类 Tab：证件资料、妈妈用品、宝宝用品、喂养用品、出院准备
- 清单项：复选框、标题、说明、推荐周数、必备标记
- 底部免责文案

写操作：

- 勾选 / 取消勾选调用 `PATCH /api/prenatal/hospital-bag/:itemCode`
- 游客或无宝宝时引导登录 / 建档

### 6.4 宝宝编辑页

修改：

- 进入页面时如果 `intent=updateBirthDate`，自动切到「已出生」并聚焦日期选择。
- 预产期宝宝显示说明卡。
- 预产期当天及之后显示「宝宝已出生，更新生日」按钮。
- 从已出生切回预产期时，先调用后端校验；若有记录，展示不可切换或强确认弹窗。

### 6.5 早教页

修改：

- `use-early-edu-page.ts`
- `WeeklyPlanTab.tsx`
- `MyPlanTab.tsx`
- 游戏详情底部按钮

预产期模式展示：

- 本周计划空态
- 游戏库可浏览
- 我的计划空态
- 加入计划 / 玩过啦入口禁用

### 6.6 成长页

修改：

- `use-growth-page.ts`
- 成长 dashboard 相关组件
- 里程碑页沿用已有 `prenatal` 空态

预产期模式：

- 生长曲线空态
- 喂养/睡眠记录空态
- 里程碑空态
- 引导「出生后开启记录」

### 6.7 辅食页

预产期模式：

- 隐藏生成计划按钮
- 展示「出生后满 4 个月开启」
- 食材库可按需开放浏览，但不允许排敏打卡

---

## 7. Mermaid 同步计划

开发前必须同步：

1. 新增 `mermaid/预产期模式首页与转出生流程.mermaid`
2. 更新 `mermaid/首页数据加载流程.mermaid`
   - 增加 `birth_date` / `expected_date` 分支
   - 预产期返回 due dashboard
3. 更新 `mermaid/早教本周计划生成与进度更新.mermaid`
   - 预产期不生成 weekly plans
   - 返回空态 + 游戏库浏览
4. 更新 `mermaid/辅食计划生成与打卡流程.mermaid`
   - 预产期 / 未满 4 月分支为空态
5. 更新 `mermaid/我的模块档案设置与账号注销流程.mermaid`
   - 增加预产期转出生入口
6. 更新 `mermaid/实体关系图.mermaid`
   - 若新增 `prenatal_checklist_records`，补充实体和关系

---

## 8. 开发 Todo

### Phase 0：规范同步与任务准备

- [ ] 新增 `mermaid/预产期模式首页与转出生流程.mermaid`
- [ ] 更新首页数据加载流程图
- [ ] 更新早教计划流程图
- [ ] 更新辅食计划流程图
- [ ] 更新我的档案设置流程图
- [ ] 若新增清单记录表，更新实体关系图
- [ ] 在 `docs/due-date-mode-requirements.md` 中保留已确认决策

### Phase 1：后端基础能力

- [ ] 新增 `server/src/common/utils/due-date.util.ts`
- [ ] 为 due-date 工具补单测：未到期、当天、过期 1 天、过期 8 天、超过 40 周边界
- [ ] 扩展 `BabyListItem` / `BabyProfileView` 返回 `profileMode` 和 due 状态字段
- [ ] 修改 `BabyService.toProfileView` 与 `listForUser`
- [ ] 新增出生后记录存在性检查方法，如 `getBornModeRecordSummary`
- [ ] 修改 `updateProfile`：支持 due -> born 保留 `expectedDate`
- [ ] 修改 `updateProfile`：born -> due 时按记录存在性校验
- [ ] 清理宝宝相关缓存：宝宝列表、首页、早教、成长、辅食、报告

### Phase 2：孕期内容包

- [ ] 新增 `server/content/prenatal/prenatal-weeks.1-40.json`
- [ ] 编写孕 1–40 周内容，包含宝宝变化、妈妈变化、准备任务、安全提示、来源
- [ ] 新增内容校验工具或在 PrenatalService 中校验
- [ ] 新增 `server/content/prenatal/sources.md`
- [ ] 新增孕期内容读取服务
- [ ] 补内容快照测试，确保 1–40 周完整且来源不为空

### Phase 3：待产包清单后端

- [ ] 新增待产包内容包 `hospital-bag-checklist.json`
- [ ] 新增实体 `PrenatalChecklistRecord`
- [ ] 新增数据库迁移
- [ ] 新增 PrenatalModule / PrenatalService / PrenatalController
- [ ] 实现 `GET /api/prenatal/hospital-bag`
- [ ] 实现 `PATCH /api/prenatal/hospital-bag/:itemCode`
- [ ] 校验宝宝访问权限
- [ ] 预产期和已出生早期都可查看清单；写操作需登录
- [ ] 补 service 单测和 controller e2e 或轻量集成测试

### Phase 4：首页后端

- [ ] 修改 `HomeDashboardView` 类型，支持 `mode='born' | 'due'`
- [ ] 保留出生后 dashboard 逻辑不变
- [ ] 新增 `buildDueDashboard`
- [ ] 接入孕期周内容
- [ ] 接入待产包进度
- [ ] 构建 `birthTransition`：预产期当天、过期 1–7 天、过期 8 天以上
- [ ] 构建 due 今日行动：待产准备、产检提醒、学习新生儿照护、更新出生日期
- [ ] 修改缓存 key，纳入 mode / expectedDate / today
- [ ] 补首页 service 单测：born 不回归、due 可返回、过期 8 天加强提示

### Phase 5：早教 / 成长 / 辅食后端空态

- [ ] 早教 `getWeeklyPlan` 预产期改为空态响应，不再直接 400
- [ ] 早教不生成 `plans`
- [ ] 成长 dashboard 预产期改为空态响应
- [ ] 里程碑 `prenatal` 空态保持
- [ ] 辅食 weekly plan 预产期改为空态响应或前端捕获业务码
- [ ] 食材库可浏览策略确认后实现
- [ ] 补对应单测

### Phase 6：AI 助手

- [ ] 扩展孕期紧急关键词
- [ ] AI prompt 增加预产期上下文
- [ ] 前端 AI 输入提示根据 `profileMode=due` 改文案
- [ ] 补安全围栏测试：孕期关键词命中 emergency
- [ ] 补普通孕期问题 prompt 快照测试

### Phase 7：前端全局类型

- [ ] 更新 `client/src/api/baby.ts`
- [ ] 更新 `client/src/types/user.ts`
- [ ] 更新 `resolve-current-baby.ts`
- [ ] 更新 `AppContext.refreshCurrentBabyWeekAge`，预产期模式不调用周龄接口或改为统一状态接口
- [ ] 更新本地缓存兼容：旧缓存没有 `profileMode` 时用 `birthDate/expectedDate` 推导

### Phase 8：首页前端

- [ ] 更新 `client/src/api/home.ts`，定义联合类型
- [ ] 拆分出生后首页组件，避免 `DueHomeView` 影响现有实现
- [ ] 新增 `DueHomeView`
- [ ] 新增倒计时卡
- [ ] 新增孕周时间轴
- [ ] 新增孕期三卡片
- [ ] 新增待产包进度卡
- [ ] 新增出生转场卡
- [ ] 点击「更新出生日期」跳转编辑页并传 intent
- [ ] 超过 7 天展示加强提示
- [ ] 补前端单测：home 类型守卫、文案渲染、锁定点击提示

### Phase 9：待产包前端

- [ ] 新增页面路由 `pages/prenatal/hospital-bag/index`
- [ ] 新增 API 文件或扩展 prenatal API
- [ ] 分类 Tab 和清单卡片
- [ ] 进度条
- [ ] 勾选 / 取消勾选
- [ ] 必备项标记
- [ ] 备注入口（可 P1）
- [ ] 游客 / 未建档引导
- [ ] 页面 readme

### Phase 10：宝宝编辑与转出生

- [ ] 编辑页支持 `intent=updateBirthDate`
- [ ] 预产期宝宝展示说明卡
- [ ] 预产期当天及之后展示「宝宝已出生，更新生日」
- [ ] due -> born 保存后更新 `currentBaby`
- [ ] born -> due 前展示校验结果
- [ ] 有出生后记录时按产品策略：第一版建议禁止并解释原因
- [ ] 成功转出生后跳首页并展示欢迎 Toast / 弹层

### Phase 11：其他模块前端空态

- [ ] 早教本周计划预产期空态
- [ ] 早教我的计划预产期空态
- [ ] 游戏详情按钮禁用 / 替换
- [ ] 成长首页预产期空态
- [ ] 喂养 / 睡眠 / 生长记录入口禁用说明
- [ ] 辅食计划预产期空态
- [ ] 我的页预产期卡片增强

### Phase 12：验证与发布

- [ ] 后端单测全量运行
- [ ] 前端单测全量运行
- [ ] 新增 `docs/due-date-mode-smoke-test.md`
- [ ] 手工验证：创建预产期宝宝
- [ ] 手工验证：预产期首页
- [ ] 手工验证：待产包勾选
- [ ] 手工验证：早教 / 成长 / 辅食空态
- [ ] 手工验证：预产期当天转出生
- [ ] 手工验证：超过 7 天加强提示
- [ ] 手工验证：已有出生后记录时切回预产期保护

---

## 9. P0 最小闭环建议

如果希望尽快恢复可用，建议第一批只做：

1. due-date 工具与宝宝列表字段。
2. 首页 due dashboard。
3. 首页前端 DueHomeView。
4. 我的页「更新出生日期」入口。
5. 早教 / 成长 / 辅食预产期空态。
6. 待产包清单后端 + 前端基础勾选。
7. 转出生保存与缓存清理。

P0 完成后，预产期宝宝从创建到首页、准备清单、出生转场就能闭环。

---

## 10. 风险与注意事项

- **缓存风险**：转出生后必须清理所有按 babyId 缓存的数据，否则首页和早教可能继续展示预产期内容。
- **类型兼容风险**：前端 `HomeDashboard` 当前是单一结构，改联合类型时要保护出生后首页不回归。
- **内容风险**：孕期 1–40 周内容不能写成医学诊断，应全部使用「可能」「常见」「如异常请就医」。
- **记录回退风险**：已出生切回预产期可能破坏记录归属，第一版建议有记录时禁止。
- **用户焦虑风险**：过期 7 天加强提示要温和，不要使用危险、异常等刺激词。
- **测试范围风险**：预产期模式会穿透首页、成长、早教、辅食、我的、AI，必须做跨模块冒烟。

