# 健康日程 P2+ 需求文档（手动补录 · 二类疫苗开关）

> 版本：v0.2（§8 已确认）  
> 日期：2026-06-02  
> 前置：`docs/health-schedule-progress-product-doc.md`（P2 已完成）、`docs/vaccine-schedule-requirements.md`  
> 关联实现：`baby_health_plan_preferences`、`health_schedule_definitions`、`baby_health_schedule_items.source=manual`

---

## 1. 背景与目标

P2 已交付「健康日程」进度表（Hero、筛选、完成/推迟/跳过、成长 Tab / 我的入口）。家长仍有两类高频诉求尚未覆盖：

1. **手动补录**：宝宝已在社区/外地接种，或门诊方案与标准库不一致，需要记入进度表。  
2. **二类疫苗开关**：家庭不打算打某些二类（如 EV71、轮状），或希望补开流感等默认未勾选项；五联与一类百白破/脊灰的替代关系需可配置。

P2+ 目标：在**不接入门诊系统**前提下，让家长能**自定义计划范围**并**补录真实记录**，且变更后首页提醒、进度统计、推送候选保持一致。

---

## 2. 范围

### 2.1 本期纳入（P2+）

| 模块 | 说明 |
|------|------|
| 二类疫苗与五联偏好页 | 按「疫苗系列」开关；保存后重算未来计划 |
| 手动添加日程 | 从标准库选针次 + 自定义条目（无标准库） |
| 补录已完成接种/体检 | 添加时可直接标记已完成并填实际日期 |
| 后端 API | `GET definitions`、`POST items`、`PATCH preferences` |
| 进度表入口 | 顶栏「管理计划」、列表底部「添加记录」 |

### 2.2 本期不纳入

- 批号 / 厂家 / 追溯码、接种证 OCR  
- 不良反应专项表单（可先用备注代替）  
- 流感「每年自动新增」周期性逻辑（仅支持手动添加 1 条或设置页勾选后生成**首条**）  
- 乙脑灭活 / 甲肝灭活等未入种子的替代程序 UI（保留文案说明，后续种子版本扩展）  
- 一类疫苗系列关闭（国家免疫规划默认**始终保留**）

---

## 3. 名词与数据基础

### 3.1 已有数据能力（无需新表）

| 实体/字段 | 用途 |
|-----------|------|
| `health_schedule_definitions` | 标准库 48 条（一类 22 + 二类 14 + 儿保 12） |
| `baby_health_schedule_items` | 宝宝实例；`definition_id` 可空（手动自定义） |
| `source` | `generated` / `manual` |
| `baby_health_plan_preferences.disabled_definition_codes` | 按 **definition code** 关闭标准库针次 |
| `baby_health_plan_preferences.use_pentavalent_replacement` | 五联替代一类百白破 1～3 + 脊灰灭活 1～2 |

### 3.2 标准库二类系列（默认勾选）

| 系列编码前缀 | 展示名 | 默认 | 剂次数 | 备注 |
|--------------|--------|------|--------|------|
| `pentavalent_*` | 五联疫苗 | 开 | 3 | 与 `use_pentavalent_replacement` 联动 |
| `pcv13_*` | 13价肺炎 | 开 | 4 | |
| `rotavirus_*` | 口服轮状 | 开 | 2 | |
| `varicella_*` | 水痘 | 开 | 2 | |
| `ev71_*` | EV71（手足口） | 开 | 2 | |
| `influenza_annual` | 流感疫苗 | **关** | 1 | `defaultSelected: false` |

一类疫苗、全部儿保：**不在本页关闭**（儿保始终按规范生成）。

---

## 4. 功能一：二类疫苗与五联偏好

### 4.1 入口

- 健康日程页顶栏右侧：**「管理计划」**（与「提醒设置」并列，或收入「管理计划」子菜单）。  
- 路由建议：`pages/health/vaccine-schedule/settings/index`（`babyId` 必传）。

### 4.2 页面结构

```
┌─────────────────────────────────────┐
│ ‹  管理接种计划                      │
├─────────────────────────────────────┤
│ 说明：调整后将更新未来待完成项，      │
│ 已完成记录保留。一类疫苗始终保留。    │
├─────────────────────────────────────┤
│ 【五联与一类替代】                    │
│  ○ 使用五联疫苗，不单独提醒           │
│    百白破第1-3剂、脊灰灭活第1-2剂     │
│    （默认开）                         │
├─────────────────────────────────────┤
│ 【二类疫苗（自愿）】                  │
│  [开关] 五联疫苗          3剂        │
│  [开关] 13价肺炎          4剂        │
│  [开关] 口服轮状          2剂        │
│  [开关] 水痘              2剂        │
│  [开关] EV71（手足口）    2剂        │
│  [开关] 流感疫苗          每年1剂    │
├─────────────────────────────────────┤
│        [ 保存并更新计划 ]            │
│ 免责：非免疫规划疫苗为自愿接种…       │
└─────────────────────────────────────┘
```

### 4.3 交互规则（已确认）

#### 4.3.1 五联替代开关 `use_pentavalent_replacement`

| 操作 | 系统行为（建议默认方案） |
|------|--------------------------|
| 开启五联 | 生成/保留五联 3 剂；**不生成** `ipv_dose1/2`、`dtap_dose1/2/3`（与现逻辑一致） |
| 关闭五联 | 停止生成五联；**恢复生成** 一类百白破 + 脊灰灭活前期剂次（若此前无 completed 记录） |
| 已有 completed 的五联或一类针 | **一律保留**，不删除、不改状态 |

#### 4.3.2 二类系列开关（按系列聚合 `disabled_definition_codes`）

| 操作 | 系统行为（**已确认 Q1=A**） |
|------|--------------------------|
| 关闭某系列 | 该系列下所有 `generated` 且 `pending/postponed` 项 → `skipped`，`skip_reason=家长关闭该系列`；`completed` 保留 |
| 开启某系列 | 对缺失的该系列 definition 补生成 `pending` 项（按生日重算日期） |
| 关闭流感 | 仅影响流感条目；默认本就未生成 |
| 保存前 | 若将跳过 N 条未来项 → **二次确认弹窗**（**已确认 Q6=A**） |

**不推荐**物理删除日程项（不利于审计与恢复）。

#### 4.3.3 保存后

1. 写入 `baby_health_plan_preferences`。  
2. 调用内部 `applyPreferencesAndRegenerate(babyId)`（可复用 `regenerateSchedule` 扩展，而非全量删 pending）。  
3. 失效 `home_dashboard` / 健康日程缓存。  
4. Toast：`计划已更新`。  
5. 返回进度表并刷新。

### 4.4 权限

与现有健康日程一致：`BabyMember` 可读写家庭成员均可修改偏好。

---

## 5. 功能二：手动补录

### 5.1 入口

- 健康日程列表底部按钮：**「添加记录」**（固定于滚动内容末尾，非 FAB 遮挡免责）。  
- 游客：点击 → 登录引导。

### 5.2 添加方式（两步）

**步骤 1：选择添加类型**

| 选项 | 说明 |
|------|------|
| 从标准库选择 | 疫苗或儿保定义列表（可搜索） |
| 自定义记录 | 无标准库编码，家长自填名称 |

**步骤 2：填写表单**

#### A. 从标准库选择

- 展示：类型、名称、剂次、一类/二类标签（疫苗）。  
- 过滤：已存在且非 `skipped` 的同 `definition_id` 项 → **禁止重复添加**，提示「已在计划中」（**已确认 Q2=A**）  
- 计划日：默认 definition 推荐日；可改。  
- **同时标记已完成**：开关，默认关；开启后必填实际日期（可早于今天）。  
- 备注：可选。

提交后：

- `source = generated` 若来自 definition 且走「纳入计划」逻辑；或统一 `manual` 若家长改期/补录？（见 §8 Q3）  
- **补录已完成** → `source=manual`，`status=completed`，`actual_date` 必填，保留 `definition_id`（**已确认 Q3=A**）。  
- **添加未来计划** → 关联 `definition_id`，`status=pending`，`source=generated`（与自动生成一致）。

#### B. 自定义记录

| 字段 | 必填 | 说明 |
|------|------|------|
| 类型 | 是 | 疫苗 / 儿保 |
| 名称 | 是 | 最长 128 字 |
| 剂次 | 否 | 如「第2针」 |
| 计划日 | 是 | |
| 是否已完成 | 否 | 默认可直接选「已接种/已体检」 |
| 实际日期 | 条件 | 已完成时必填 |
| 备注 | 否 | 接种点、批号等家长自记 |

- `definition_id = null`  
- `source = manual`  
- 不参与二类系列开关（无 series code）

### 5.3 业务规则

| 规则 | 说明 |
|------|------|
| 计划日 | 允许早于今天（补录历史）；允许晚于今天（未来提醒） |
| 重复 | 同宝宝同 `definition_id` 最多 1 条非 `skipped`（**Q2=A**） |
| 统计 | `completed` 计入进度；`manual` 与 `generated` 一致 |
| 首页/推送 | 仅 `pending/postponed` 且日在窗口内 |
| 删除 | P2+ 可不做物理删除；仅跳过/完成（与现逻辑一致） |

### 5.4 标准库列表 API 展示分组

`GET /api/health-schedule/definitions?scheduleType=vaccine` 返回：

- 一类疫苗（只读展示，不可在此关闭）  
- 二类疫苗（按系列分组，供添加时选择）  
- 儿保  

添加页**不展示**已因偏好关闭的系列针次，或展示但置灰并说明「已在管理计划中关闭」。

---

## 6. API 设计（草案）

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/health-schedule/definitions` | 标准库列表；query: `scheduleType`, `vaccineClass`, `forBabyId`（过滤已关闭系列） |
| GET | `/api/health-schedule/baby/:babyId/preferences` | 读取偏好 + 系列开关 UI 状态 |
| PATCH | `/api/health-schedule/baby/:babyId/preferences` | body: `usePentavalentReplacement`, `enabledSeriesCodes[]` 或 `disabledDefinitionCodes[]` |
| POST | `/api/health-schedule/baby/:babyId/items` | 手动/补录添加 |

### 6.1 `PATCH preferences` 请求体（建议）

```json
{
  "usePentavalentReplacement": true,
  "disabledSeries": ["rotavirus", "ev71"],
  "disabledDefinitionCodes": []
}
```

服务端将 `disabledSeries` 展开为对应 codes 写入 `disabled_definition_codes`（与现有字段兼容）。

系列枚举建议：

`pentavalent` | `pcv13` | `rotavirus` | `varicella` | `ev71` | `influenza`

### 6.2 `POST items` 请求体（建议）

```json
{
  "scheduleType": "vaccine",
  "definitionId": "uuid-or-null",
  "title": "自定义名称",
  "doseLabel": "第2剂",
  "plannedDate": "2025-03-01",
  "status": "completed",
  "actualDate": "2025-03-01",
  "note": "在XX社区接种"
}
```

校验：`class-validator`；`status=completed` 时 `actualDate` 必填。

---

## 7. 前端页面与组件

| 路径 | 说明 |
|------|------|
| `pages/health/vaccine-schedule/settings/index` | 管理计划（二类+五联） |
| `pages/health/vaccine-schedule/add/index` | 添加记录向导 |
| 修改 `HealthScheduleContent` | 顶栏「管理计划」、底部「添加记录」 |
| `api/health-schedule.ts` | 新增 definitions / preferences / createItem |

组件拆分（遵循 .cursorrules）：

- `VaccineSeriesToggleList`  
- `PentavalentReplacementCard`  
- `AddScheduleItemForm`  
- `DefinitionPicker`  

---

## 8. 产品确认结论（2026-06-02）

| 题号 | 结论 |
|------|------|
| Q1 | **A**：关闭系列 → `pending/postponed` 改 `skipped`；已完成保留；再开启补回 `pending` |
| Q2 | **A**：每个 `definition_id` 最多 1 条非 `skipped` |
| Q3 | **A**：标准库补录已完成 → `source=manual` + `completed`，保留 `definition_id` |
| Q4 | **A**（未单独投票，沿用推荐）：一类仅文案说明，不可关闭 |
| Q5 | **A**：管理计划页流感开关 → 生成 1 条 `influenza_annual` |
| Q6 | **A**：保存前若将跳过 N 条 → 二次确认弹窗 |

---

## 9. 验收标准（P2+）

### 9.1 二类疫苗开关

- [ ] 管理页展示五联替代开关 + 6 个二类系列开关，状态与当前宝宝一致。  
- [ ] 关闭轮状后，轮状未来项不再出现在进度表（skipped），首页不提醒。  
- [ ] 再次开启轮状后，缺失剂次重新出现且日期按生日计算。  
- [ ] 关闭五联后，一类百白破/脊灰前期剂次出现在计划中（若尚未 completed）。  
- [ ] 已完成接种记录在任何开关操作后仍存在。

### 9.2 手动补录

- [ ] 可从标准库添加未来计划项，首页在窗口内可提醒。  
- [ ] 可补录「已完成」历史接种，进度统计 completed +1。  
- [ ] 可添加自定义名称疫苗/儿保，列表展示正常。  
- [ ] 游客不可写，家庭成员可写。

### 9.3 合规

- [ ] 管理页、添加页含免责；无「必须接种」表述。

---

## 10. 开发任务拆分（确认后执行）

| ID | 任务 | 依赖 |
|----|------|------|
| P2P-01 | ~~确认 §8 问题~~ | 已完成 |
| P2P-02 | 后端：series 展开、`PATCH preferences`、`applyPreferences` | 已完成 |
| P2P-03 | 后端：`GET definitions`、`POST items` | 已完成 |
| P2P-04 | 前端：管理计划页 | 已完成 |
| P2P-05 | 前端：添加记录页 | 已完成 |
| P2P-06 | 进度表入口联动 | 已完成 |
| P2P-07 | Mermaid：偏好变更流程图更新 | 待办 |

---

## 11. 变更记录

| 日期 | 版本 | 说明 |
|------|------|------|
| 2026-06-02 | v0.1 | P2+ 草案：手动补录 + 二类疫苗/五联偏好 |
| 2026-06-02 | v0.2 | §8 六题确认（Q1–Q3、Q5–Q6=A；Q4 沿用推荐） |
| 2026-06-02 | v1.0 | 前后端实现：settings/add 页、API、进度表入口 |

## 12. 实现说明（v1.0）

- 后端：`health-schedule-series.constant.ts`；`applyPlanPreferences` 关闭系列时 skip、开启时删除「家长关闭」的 skipped 再 `regenerateSchedule`。
- 新宝宝默认 `disabled_definition_codes` 含 `influenza_annual`（流感默认关）。
- 前端：`pages/health/vaccine-schedule/settings`、`add`；列表底「管理接种计划 / 添加记录」；独立页顶栏「管理计划」。
