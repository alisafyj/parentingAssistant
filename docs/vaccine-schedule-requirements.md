# P2 接种计划与健康日程需求文档

> 版本：v0.1 需求确认稿  
> 日期：2026-06-01  
> 来源：PRD V2.2 `4.2.4 今日行动便签`、`8.4 提醒管理`、`12.4 P2 数据实体`；产品勾选确认（2026-06-01）  
> 状态：**已确认范围，待进入 Mermaid 评审后开发（P2）**  
> 关联图：`mermaid/接种计划生成与首页联动流程.mermaid`、`mermaid/实体关系图.mermaid`、`mermaid/提醒订阅与推送流程.mermaid`

## 1. 产品确认结论（2026-06-01）

| 题号 | 结论 |
|------|------|
| Q1 时间表来源 | **一类疫苗 + 常见二类疫苗**，创建已出生宝宝时**默认勾选**生成计划（家长可后续调整） |
| Q2 儿保范围 | **疫苗 + 儿保**共用「健康日程」模型，首页今日便签**两类均动态展示** |
| Q3 首页展示 | 计划日前 **N 天**内出现在便签；**N 与提醒设置联动**（扩展 `advance_days`） |
| Q4 家长操作 | **已接种**、**推迟计划日**、**跳过**、**手动添加**二类/补种针 |
| Q5 早产/生日 | 仅按**实际出生日**排期，**不校正胎龄**；修改出生日后：**未来项重算，已接种记录保留** |
| Q6 落地页 | **独立页面** `pages/health/vaccine-schedule`（首页「查看提醒」跳转此页，可定位到具体条目） |
| Q7 订阅推送 | **本期纳入**：疫苗/儿保提醒开关 + 按计划项发送微信订阅消息（依赖模板 ID） |
| Q8 优先级 | **P2**：先需求文档与 Mermaid，再排期开发（替换首页写死文案为交付里程碑之一） |
| Q9 满 1 岁 | **继续展示 1～6 岁**完整接种/儿保计划，不因满 1 岁停止生成新针次 |
| Q10 权限 | **当前宝宝**维度；家庭成员权限与喂养/睡眠等记录**一致**（可读写，遵循 `BabyMember`） |

合规边界不变：仅提供科普与日程记录辅助，**不构成医疗建议或诊断**；不良反应仅客观记录并提示就医。

---

## 2. 模块定位

### 2.1 要解决的问题

| 现状 | 目标 |
|------|------|
| `HomeService.buildTodayActions` 写死「五联疫苗第 2 针」 | 按宝宝生日与健康日程表动态生成文案 |
| 点击疫苗跳转「提醒管理」仅开关订阅 | 跳转**健康日程独立页**，查看详情并标记状态 |
| PRD P2「疫苗/儿保业务表」未建 | 建立定义库 + 宝宝实例 + 与推送/首页联动 |
| `reminder_preferences` 无业务载荷 | 推送 payload 关联具体 `schedule_item_id` |

### 2.2 模块名称

对外产品名建议：

- 页面标题：**接种与健康日程**（或「疫苗与儿保」）
- 技术模块：`health-schedule`（统一疫苗与儿保，避免两套并行表）

### 2.3 不在本期范围（可写 P2+）

| 能力 | 说明 |
|------|------|
| 运营后台编辑疫苗库 | 首版用 `server/content/health-schedule/*.json` 种子 + 导入脚本 |
| 接种证 OCR / 批次扫码 | 可手填备注，不做识别 |
| 社区/医院排号对接 | 无 |
| 医学禁忌智能判断 | 仅展示禁忌提示文案，不拦截接种决策 |
| 港澳台/海外免疫程序 | 首版仅**中国大陆常用程序**参考表 |

---

## 3. 当前实现基础

已有能力：

- 首页 `todayActions` 结构已支持 `type: 'vaccine' | ...`（`client/src/api/home.ts`）。
- 提醒偏好实体 `reminder_preferences`（疫苗/儿保/每日总结开关、`advance_days`）。
- 提醒推送日志 `reminder_push_logs`、订阅授权流程（`docs/p1c-reminder-report-export-requirements.md`）。
- 首页缓存键 `baby:{id}:home_dashboard:*`，状态变更后需失效。

缺口：

- 无健康日程定义表、无宝宝计划项表。
- 无独立健康日程页面。
- 首页疫苗文案写死于 `server/src/modules/home/home.service.ts`。
- 儿保未进入 `todayActions`。
- 推送任务未读取真实计划项。

---

## 4. P2 范围

### 4.1 必做（MVP）

| 能力 | 说明 |
|------|------|
| 标准库种子 | 一类疫苗全量 + 常见二类默认勾选（见附录 A） |
| 儿保节点 | 42 天、3/6/9/12 月等常规儿保（与疫苗共用模型 `schedule_type=checkup`） |
| 计划生成 | 宝宝存在 `birth_date` 时自动生成全表；转出生/补填生日时触发 |
| 独立页面 | `pages/health/vaccine-schedule`：月历/时间轴、状态筛选、条目详情 |
| 状态操作 | 已接种、推迟、跳过、手动加针 |
| 首页联动 | 替换静态疫苗；按 N 天窗口展示疫苗/儿保（优先级高于游戏） |
| 提醒联动 | 扩展提前天数；推送内容含疫苗名/剂次/计划日 |
| 改生日重算 | 未发生项按新生日重算；`completed` 项保留 |
| 游客态 | 示例日程 + 登录引导 |
| 预产期模式 | 不展示接种计划（无 `birth_date`） |

### 4.2 与 NEXT-11 的边界

| 项 | 健康日程 P2 | NEXT-11 提醒 P1 |
|----|-------------|-----------------|
| 订阅授权 UI | 复用现有提醒管理页 | 已有 |
| 推送内容 | **由健康日程模块提供待推列表** | 负责发送与日志 |
| 模板 ID | 消费 `WECHAT_SUBSCRIBE_TEMPLATE_VACCINE` / `CHECKUP` | 环境变量 |

建议实现顺序：**先健康日程数据与首页展示 → 再接通 Bull 推送**（同一 P2 迭代内可分期提交）。

### 4.3 暂不做

- 胎龄校正开关（产品已明确不做）。
- 接种机构 LBS、预约号源。
- 周报/年报中的接种专章（可 P2+ 预留 snapshot 字段）。

---

## 5. 用户故事

### 5.1 新生儿家长

作为刚登记出生日的家长，我希望 App 自动列出未来要打的疫苗和儿保时间，不用自己查表计算。

### 5.2 接种日当天家长

作为接种日当天的家长，我希望首页「今天」里看到今天要打的疫苗和要做的儿保，点进去能确认并标记「已接种」。

### 5.3 推迟/跳过

作为需要改期的家长，我希望把某一针推迟到下周，或标记「本针已在别处接种/医生建议暂缓」，系统不要再把它当作逾期轰炸。

### 5.4 二类疫苗选择

作为选择五联/肺炎的家长，我希望默认计划里已有常见二类，也可以手动增加或关闭某一类。

### 5.5 订阅提醒

作为开启疫苗提醒的家长，我在接种日前 N 天收到微信订阅消息，内容与首页便签一致。

### 5.6 家庭成员

作为被邀请的爸爸/奶奶，我可以在权限范围内帮宝宝标记「已接种」，与记喂养一致。

---

## 6. 页面与交互

### 6.1 入口

| 入口 | 行为 |
|------|------|
| 首页今日便签 · 疫苗/儿保行 | 「查看提醒」→ `pages/health/vaccine-schedule?babyId=&itemId=`（定位高亮） |
| 我的 → 提醒管理 | 仍管订阅开关；可增加「查看接种计划」次要链接 |
| 成长管理（可选 P2+） | 快捷入口卡片，非必须 |

### 6.2 独立页 `pages/health/vaccine-schedule`

推荐布局：

| 区域 | 说明 |
|------|------|
| 顶栏 | 返回、标题「接种与健康日程」、宝宝名 |
| 筛选 Tab | 全部 / 待接种 / 已完成 / 已跳过 |
| 时间轴 | 按月分组；每条：类型图标（疫苗💉/儿保🩺）、名称、剂次、计划日、状态标签 |
| 详情操作 | 底部或侧滑：标记已接种、推迟、跳过、编辑备注 |
| 添加 | FAB 或底部按钮「添加接种/儿保」→ 从定义库选手动项 |
| 设置入口 | 「管理二类疫苗」→ 勾选启用/停用哪些二类系列 |
| 免责 | 页底固定科普免责 |

### 6.3 首页今日便签规则

对齐 PRD `4.2.4`：

1. **优先级**：疫苗 / 儿保 ＞ 游戏 ＞ 喂养 / 睡眠。
2. **出现条件**：存在 `planned_date` 落在 `[today, today + N]` 且 `status = pending` 的项（N = 用户 `advance_days`，建议扩展为 `0 | 1 | 2 | 3`，默认 1）。
3. **条数**：疫苗+儿保合计最多展示 **2 条**（可配置常量）；超出项仅在独立页查看。
4. **文案模板**：
   - 疫苗：`{计划日文案} {疫苗名} {剂次}，{tips 摘要}`，如「今天上午 五联疫苗 第 2 针，记得带接种证」
   - 儿保：`{计划日文案} {儿保名称}`，如「本周三 3 月龄儿保，带好体检本」
5. **无待办**：不插入疫苗/儿保行（不展示写死占位）；若整日程为空可展示 PRD 轻文案（可选 P2+）。
6. **完成后**：用户标记已接种后，该项不再进入便签；可选展示绿色勾样式（PRD 打卡联动，P2+ 动效）。

### 6.4 游客态

- 展示示例宝宝 8 周龄的示例日程（只读）。
- 标记已接种 / 推迟 / 添加 → 登录引导。

---

## 7. 业务流程

### 7.1 计划生成（宝宝已有出生日）

1. 创建宝宝或转出生写入 `birth_date`。
2. 读取 `health_schedule_definitions` 种子（一类全选 + 默认二类 `default_selected=true`）。
3. 读取宝宝二类偏好（无则默认种子勾选）。
4. 按 `recommended_day_offset`、剂次间隔、互斥规则计算每一针 `planned_date`。
5. 批量写入 `baby_health_schedule_items`（`status=pending`）。
6. 清理 `home_dashboard` 缓存。

### 7.2 修改出生日

1. 用户更新 `baby.birth_date`。
2. 保留 `status in (completed)` 的实例（`actual_date` 不变）。
3. `pending | postponed` 项按新生日重算 `planned_date`（保留家长推迟偏移量策略见 8.4）。
4. 清理相关缓存。

### 7.3 标记已接种

1. 用户在独立页或详情弹窗提交：`actual_date`（默认今天）、可选备注。
2. 更新 `status=completed`，写 `completed_at`。
3. 清理首页/推送调度缓存。

### 7.4 推迟 / 跳过 / 手动添加

见第 8 节状态机。

### 7.5 推送

1. 每日定时任务（建议 08:00，与现有提醒流程一致）。
2. 查询：`reminder_preferences.vaccine_enabled/checkup_enabled` + `advance_days=N` + 计划日在 `today+N` 的 `pending` 项。
3. 组装订阅消息 payload（疫苗/儿保分模板）。
4. 写 `reminder_push_logs`；模板未配置则 mock。

详细步骤见 `mermaid/接种计划生成与首页联动流程.mermaid`。

---

## 8. 数据模型

### 8.1 `health_schedule_definitions`（标准库）

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | uuid | PK |
| `code` | varchar UK | 稳定编码，如 `dtap_5in1_dose2` |
| `schedule_type` | enum | `vaccine` / `checkup` |
| `name` | varchar | 展示名，如「五联疫苗」「3 月龄儿保」 |
| `dose_label` | varchar nullable | 如「第 2 针」 |
| `vaccine_class` | enum nullable | `national_class1` / `class2`（儿保为空） |
| `default_selected` | boolean | 二类默认是否纳入新宝宝计划 |
| `recommended_day_offset` | int | 相对出生日的推荐天数（主排序依据） |
| `min_day_offset` | int nullable | 最早可接种日（间隔下限） |
| `max_day_offset` | int nullable | 最晚建议日（逾期提示用） |
| `depends_on_code` | varchar nullable | 上一针 definition code（间隔计算） |
| `min_interval_days` | int nullable | 与依赖针最小间隔 |
| `tips` | text | 简短提示，如「记得带接种证」 |
| `sort_order` | int | 同日内展示顺序 |
| `status` | enum | `active` / `inactive` |

### 8.2 `baby_health_schedule_items`（宝宝实例）

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | uuid | PK |
| `baby_id` | uuid FK | |
| `definition_id` | uuid FK nullable | 手动补种可无定义 |
| `schedule_type` | enum | 冗余便于查询 |
| `title` | varchar | 冗余展示名（手动项必填） |
| `dose_label` | varchar nullable | |
| `planned_date` | date | 计划日 |
| `actual_date` | date nullable | 实际接种/体检日 |
| `status` | enum | 见 8.3 |
| `source` | enum | `generated` / `manual` |
| `postpone_count` | int | 推迟次数（可选） |
| `skip_reason` | text nullable | |
| `note` | text nullable | 备注、接种点等 |
| `completed_by` | uuid nullable | 操作人 user_id |
| `created_at` / `updated_at` | timestamptz | |

唯一约束建议：`(baby_id, definition_id)` 当 `definition_id` 非空且 `status != skipped` 时唯一。

### 8.3 `baby_health_plan_preferences`（宝宝二类偏好，可选表或 jsonb）

| 字段 | 说明 |
|------|------|
| `baby_id` | |
| `enabled_definition_codes` | jsonb 字符串数组，未列出的二类不生成 |

首版也可在生成时写死「默认二类集合」，家长关闭某系列时批量 `skipped` 未来 pending 项。

### 8.3 状态枚举 `HealthScheduleItemStatus`

| 值 | 含义 | 首页便签 | 推送 |
|----|------|----------|------|
| `pending` | 待接种/待体检 | 在窗口内展示 | 可推 |
| `completed` | 已完成 | 不展示 | 不推 |
| `postponed` | 已推迟（仍有 planned_date） | 按新日期窗口 | 按新日期 |
| `skipped` | 跳过 | 不展示 | 不推 |

### 8.4 推迟规则

- 用户选择新 `planned_date`（必须 ≥ 今天）。
- `postpone_count += 1`。
- 若与下一针间隔冲突，**下一针 pending 项自动顺延**（服务端重算）或提示家长手动调整——**建议 P2 采用自动顺延**并记日志。

### 8.5 与 `reminder_preferences` 扩展

| 字段 | 变更 |
|------|------|
| `advance_days` | 扩展为 `0～3`（当天、提前 1/2/3 天），同时驱动首页便签窗口与推送 |

---

## 9. API 草案

统一前缀建议：`/api/health-schedule`。

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/definitions` | 标准库（含二类，供手动添加） |
| GET | `/baby/:babyId/items` | 宝宝日程列表（支持 `from` `to` `status` `type`） |
| GET | `/baby/:babyId/upcoming` | 首页 & 推送用：窗口内待办，含排序 |
| POST | `/baby/:babyId/generate` | 强制重新生成（改偏好后，需权限） |
| POST | `/baby/:babyId/items` | 手动添加 |
| PATCH | `/items/:itemId` | 更新状态、日期、备注 |
| PATCH | `/baby/:babyId/preferences` | 更新二类勾选 |

`GET /api/home/dashboard` 内部改为调用 `upcoming`，删除 `static-vaccine-*`。

### 9.1 `upcoming` 响应片段（供首页）

```json
{
  "items": [
    {
      "id": "uuid",
      "scheduleType": "vaccine",
      "title": "五联疫苗",
      "doseLabel": "第 2 针",
      "plannedDate": "2026-06-01",
      "displayText": "今天上午五联疫苗第 2 针，记得带接种证",
      "actionText": "查看提醒",
      "priority": 1
    }
  ]
}
```

---

## 10. 首页 `todayActions` 映射

| `scheduleType` | `TodayActionType` | 说明 |
|----------------|-------------------|------|
| `vaccine` | `vaccine` | 沿用现有类型与图标 |
| `checkup` | 新增 `checkup` 或复用 `vaccine` 样式区分 | **建议新增 `checkup` 类型**，前端红色角标文案区分 |

需同步修改：

- `server/src/modules/home/home.service.ts`
- `client/src/api/home.ts`
- `client/src/pages/index/utils/home-navigation.ts`（`checkup` → 健康日程页）
- `client/src/pages/index/utils/home-ui.ts`（图标）

---

## 11. 缓存与一致性

| 键 | 失效时机 |
|----|----------|
| `baby:{id}:home_dashboard:*` | 任意 schedule item 变更、生日变更、偏好变更 |
| `baby:{id}:health_schedule:*` | 同上 |

与辅食/里程碑一致：**写后删缓存**，不依赖 TTL 纠错。

---

## 12. 权限与安全

- 所有写操作走 `BabyService.assertUserCanAccessBaby`。
- 家庭成员权限与 `FeedingRecord` 一致（产品确认 Q10A）。
- 导出/注销时需级联删除或匿名化 `baby_health_schedule_items`（对齐 P1 数据删除策略）。

---

## 13. 验收标准

### 13.1 功能

- [ ] 新创建已出生宝宝自动生成计划，一类齐全、默认二类已纳入。
- [ ] 首页不再出现写死「五联第 2 针」；待办与计划日/N 天窗口一致。
- [ ] 儿保待办可在首页展示且跳转独立页。
- [ ] 标记已接种后首页与推送均不再出现该项。
- [ ] 推迟、跳过、手动加针可用且状态正确。
- [ ] 修改出生日后未来 pending 重算，已完成保留。
- [ ] 开启疫苗/儿保提醒且在提前 N 天能收到推送（或 mock 日志含正确 payload）。
- [ ] 预产期宝宝无接种入口；游客只读示例。

### 13.2 合规

- [ ] 页面含固定免责文案。
- [ ] 无诊断性表述；跳过/异常仅记录与就医提示。

---

## 14. 开发 Todo（P2）

| ID | 任务 | 交付物 |
|----|------|--------|
| P2H-01 | ER + 流程图 | 已交付：`实体关系图.mermaid`、`接种计划生成与首页联动流程.mermaid` |
| P2H-02 | 种子 JSON + 导入脚本 | `server/content/health-schedule/definitions.json` |
| P2H-03 | 后端 `health-schedule` 模块 | 实体、迁移、Service、Controller |
| P2H-04 | 宝宝创建/转出生钩子 | 自动生成计划 |
| P2H-05 | 首页接入 | 替换 `buildTodayActions` 静态疫苗 |
| P2H-06 | 小程序独立页 + API | `pages/health/vaccine-schedule` |
| P2H-07 | 提醒推送接入 | 扩展 Bull 任务与 `advance_days` |
| P2H-08 | 冒烟清单 | `docs/health-schedule-smoke-test.md` |

---

## 15. 附录 A：种子数据（已落盘）

**文件路径**：`server/content/health-schedule/definitions.json`  
**说明文档**：`server/content/health-schedule/readme.md`

### A.1 权威来源

| 类型 | 来源 |
|------|------|
| 一类疫苗 | 《国家免疫规划疫苗儿童免疫程序及说明（2021年版）》，国卫疾控发〔2021〕10号 |
| 儿保 | 《国家基本公共卫生服务规范》0～6岁儿童健康管理 + 42天检查惯例 |
| 二类疫苗 | 国内门诊常用程序归纳（非强制免费项目），见 readme 免责声明 |

### A.2 种子统计（v1）

| 类别 | 条数 | 说明 |
|------|------|------|
| 一类疫苗 | 22 剂 | 含乙肝3、卡介苗1、脊灰4、百白破4+白破1、麻腮风2、乙脑减毒2、流脑4、甲肝减毒1 |
| 二类疫苗（默认勾选） | 14 剂 | 五联3、13价肺炎4、轮状2、水痘2、EV71 2；流感1条默认不勾选 |
| 儿保 | 12 次 | 42天 + 3～36月龄8次 + 4～6岁各1次 |

### A.3 互斥组（生成计划时使用）

| planGroup | 说明 |
|-----------|------|
| `primary_infant_series` | 默认同时含一类（百白破1～3、脊灰灭活1～2）与五联（replacement）；生成逻辑应**优先五联**时跳过对应一类剂次 |
| `je_program` / `hepa_program` | 默认仅减毒活路径；灭活多剂程序未入种子 |

### A.4 后续校对

- 地方补种政策、联合疫苗替代规则以门诊为准，种子可版本化升级（`version` 字段）。
- 流感等季节性疫苗需 P2 实现 `isRecurring` 年度提醒逻辑。

---

## 16. 附录 B：与现有写死逻辑对照

替换位置：

```358:366:server/src/modules/home/home.service.ts
    const actions: HomeDashboardView['todayActions'] = [
      {
        id: `static-vaccine-${todayYmd}`,
        type: 'vaccine',
        icon: 'syringe',
        text: '今天上午五联疫苗第 2 针，记得带接种证',
        actionText: '查看提醒',
      },
    ];
```

改为：若 `upcoming` 无疫苗/儿保项，则 **不 push** 该占位对象。

---

## 17. 变更记录

| 日期 | 版本 | 说明 |
|------|------|------|
| 2026-06-01 | v0.1 | 初稿，纳入产品 10 题勾选结论 |
| 2026-06-01 | v0.2 | 落盘权威来源种子 `server/content/health-schedule/definitions.json` |
