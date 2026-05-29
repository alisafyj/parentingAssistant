# 预产期模式 Phase 2 需求与开发 Todo

| 属性 | 说明 |
| ---- | ---- |
| 文档版本 | V2.2（Phase 2 已落地 + Phase 3 成长胎儿估重已立项） |
| 日期 | 2026-05-29 |
| 前置文档 | `docs/due-date-mode-requirements.md`（V1.1）、`docs/due-date-mode-implementation-plan.md` |
| 关联提交 | `8768fda` Phase 1；`91bc680` Phase 2 主链路 |
| 本文目标 | Phase 2：内容运营化、孕周详情、转出生、AI/早教孕期化、状态治理；**Phase 3：预产期成长模块胎儿估重 + B 超百分位（§16）** |

> 产品定位不变：仅健康科普，不构成医疗建议或诊断。孕期与出生后能力边界仍遵守 V1 非目标。

---

## 1. 沟通回顾与 Phase 1 基线

### 1.1 已沟通并确认的 Phase 2 方向

| 方向 | 说明 |
| ---- | ---- |
| 孕周内容运营化 | 1–40 周内容需可维护、可审核、可扩展字段；首页卡片可跳转**孕周详情页** |
| 转出生向导 | 预产期当天/超期引导填写生日，分步说明解锁能力，不是仅在编辑页改字段 |
| AI 预设问题 | 预产期宝宝进入 AI 时，预设分类与问题改为**孕期话题**（待产、产检、胎动、新生儿准备等） |
| 成长模块孕期化 | Phase 2 已做关注点卡片（过渡）；**Phase 3 以胎儿估重 + B 超百分位为核心**（参考孕算，见 §16） |
| 早教模块胎教 | 本周计划区展示**胎教/孕期互动**内容；游戏库仍可浏览出生后游戏（只读预习） |
| 模式切换状态 | 预产期 ↔ 已出生切换时，前后端缓存、`currentBaby`、各 Tab 数据必须一致刷新 |

### 1.2 已锁定产品决策（2026-05-29）

| # | 议题 | 决策 |
| - | ---- | ---- |
| 1 | 转出生生日可否早于预产期 3 周以上 | **允许**（支持早产等场景）；仅校验「不晚于今天」及合理下限（如不早于 280 天前等由后端统一约束，**不**因早于预产期 N 周而拦截） |
| 2 | 胎教是否打卡 | **完全只读**：无完成态、无本地打卡、无写入业务表 |
| 3 | AI 预设问题配置 | **走服务端接口** `GET /api/ai/preset-questions`，按 `babyId` + 孕周返回；前端不写死分类表 |
| 4 | 孕周详情分享海报 | **不做**（Phase 2 范围外，不预留入口） |

### 1.3 Phase 1 已实现（不再重复开发）

- 后端：`due-date.util`、`Baby.profileMode`、`GET /api/home/dashboard` 的 `mode=due`、`GET /api/growth/dashboard` 预产期分支、`education/nutrition` 预产期空态、`prenatal` 模块（周内容 JSON、待产包 API）
- 前端：首页 `DueWeekNavStrip` + `DueHomeContentCards`、`pages/prenatal/hospital-bag`、成长/早教/辅食空态、`CurrentBabyState.profileMode`
- 内容：`server/content/prenatal/prenatal-weeks.1-40.json`（**当前为模板化占位，需 Phase 2 运营重写**）

### 1.4 Phase 1 明显缺口（Phase 2 必须补齐）

| 缺口 | 现状 |
| ---- | ---- |
| 孕周详情页 | 点击孕周仅 `loadDashboard(week)` 换首页三卡文案，无独立详情 |
| 内容差异化 | 多周 `babyChange/motherChange` 文案雷同，缺少 `visualHint`、章节化正文 |
| 转出生 | 仅有 `birthTransition` 卡片跳转编辑页，无向导、无统一缓存清理 |
| AI 预设 | 仍使用出生后分类（喂养/睡眠/早教…），`babyLabel` 未展示孕周 |
| 成长 Tab | Phase 1 仅空态；Phase 2 有关注点卡片但**无 B 超估重/百分位**，用户仍感知「无内容」→ Phase 3 补齐 |
| 早教 Tab | 仅「出生后生成计划」空态，无胎教内容包 |
| 状态切换 | 保存档案后 `setCurrentBaby` 有更新，但**未**统一失效首页/成长/早教/AI 会话缓存 |

---

## 2. Phase 2 产品目标

### 2.1 目标

1. **可运营**：运营可通过 JSON（后续可接 CMS）维护 1–40 周丰富内容，带审核状态与来源标注。
2. **可深读**：首页三卡 + 「查看本周详情」进入孕周详情，支持分段阅读与安全提示。
3. **可转场**：转出生向导降低填生日门槛，转场后各模块自动切到出生后逻辑。
4. **可咨询**：AI、成长、早教在预产期模式下提供**孕期价值**，而非空白或报错。
5. **可信赖**：模式切换后无「仍显示孕期 UI / 仍请求孕期接口」的脏状态。

### 2.2 非目标（延续 V1）

- 不做产检诊断、胎儿异常判断、用药剂量建议。
- 不开放出生后打卡（早教玩过啦、辅食排敏、生长录入）直到 `birthDate` 写入。
- 胎教**完全只读**：无打卡、无完成进度、无「玩过啦」类交互。
- 第一版胎教不做音频播放（可文案 + 图示；音频列为 Phase 3）。
- 孕周详情**不做分享海报**。

---

## 3. 孕周内容运营化

### 3.1 内容模型升级

在现有 `prenatal-weeks.1-40.json` 上扩展字段（向后兼容）：

```json
{
  "pregnancyWeek": 28,
  "title": "第 28 周",
  "babyChange": "首页卡片摘要（1–2 句）",
  "motherChange": "首页卡片摘要",
  "prepareTask": "首页卡片摘要",
  "safetyTip": "统一安全收束文案",
  "visualHint": "约茄子大小",
  "sections": [
    { "key": "baby", "title": "宝宝这周", "body": "详情正文…" },
    { "key": "mother", "title": "妈妈感受", "body": "…" },
    { "key": "prepare", "title": "准备建议", "body": "…" },
    { "key": "partner", "title": "给家人的小贴士", "body": "…" }
  ],
  "relatedActions": [
    { "type": "hospital_bag", "label": "查看待产包" },
    { "type": "ai", "prompt": "孕 28 周胎动变少怎么办？" }
  ],
  "sourceName": "ACOG / NHS 公开资料改写",
  "sourceUrl": "https://…",
  "reviewStatus": "approved",
  "contentVersion": "prenatal-week-28-v2",
  "sortOrder": 280
}
```

**运营规则**

- 仅 `reviewStatus=approved` 对 C 端可见。
- 首页卡片用摘要字段；详情页用 `sections`。
- 每周至少 1 条 `safetyTip`；异常症状统一「请及时就医」。
- 提供 `scripts/generate-prenatal-content.mjs` 的**人工润色流程**说明（模板生成 → 编辑 → 审核）。

### 3.2 内容生产 Todo（运营侧，可与研发并行）

| 批次 | 孕周 | 优先级 | 说明 |
| ---- | ---- | ------ | ---- |
| A | 36–40 | P0 | 临产周，待产/分娩准备密集 |
| B | 28–35 | P0 | 用户活跃高峰 |
| C | 13–27 | P1 | 中期变化 |
| D | 1–12 | P1 | 早孕，注意与「末次月经」口径说明 |

### 3.3 接口

| 方法 | 路径 | 说明 |
| ---- | ---- | ---- |
| GET | `/api/prenatal/weeks/:week?babyId=` | 已有；响应增加 `sections`、`visualHint`、`relatedActions` |
| GET | `/api/prenatal/weeks?babyId=` | **新增** 可选：周列表摘要（供运营校验/未来搜索） |

首页 `DueHomeDashboard` 继续聚合当前周；详情页单独拉取完整周内容。

---

## 4. 孕周详情页

### 4.1 路由与入口

- 新页面：`pages/prenatal/week-detail/index`
- 入口：
  - 首页孕周导航点击（已解锁周）→ 详情页，带 `week` 参数
  - 首页三卡「查看详情」
  - 成长/早教模块内链到同一详情（可选锚点 `section=baby`）

### 4.2 页面结构

1. 顶栏：第 N 周 · `visualHint`
2. 分段正文（`sections`）
3. 安全提示条（`safetyTip`）
4. 相关行动：`待产包` / `问 AI`（**不含分享海报**）
5. 底部免责

### 4.3 锁定周交互

- `dueNav.locked=true`：Toast 保持；可选增加「预览标题」弱展示（不展示完整正文）。

---

## 5. 转出生向导

### 5.1 触发条件

| 场景 | 行为 |
| ---- | ---- |
| 预产期当天 | 首页 `birthTransition` + 可选全屏向导 Step 1 |
| 超过预产期 | 每日最多 1 次轻提示（本地记录 `lastBirthPromptYmd`） |
| 用户主动 | 我的 / 状态条 / 首页按钮「宝宝已出生」 |

### 5.2 向导步骤（建议 3 步）

```text
Step 1 确认状态
  - 文案：宝宝是否已经出生？
  - 按钮：已出生 / 还在等待

Step 2 填写生日
  - 日期选择器：不得晚于今天；**允许早于预产期任意天数**（含早产，早于预产期 3 周以上亦可）
  - 可选轻提示（非拦截）：若生日早于预产期较多，展示「如为早产儿，出生后内容将按实际生日计算周龄」
  - 说明：填写后将按出生日期计算周龄

Step 3 转场成功
  - 欢迎文案 + 当前为第 0 周
  - 按钮：去看看宝宝首页 / 记录第一次喂奶（跳转成长 Tab 并打开喂养弹窗）
```

### 5.3 保存与系统动作

调用现有 `PATCH /api/baby/:id`（`birthDate` 写入，`expectedDate` 保留）。

**转场后必须执行（前后端契约）**

| 层级 | 动作 |
| ---- | ---- |
| 后端 | 失效 `baby:{id}:home_dashboard:*`、周计划/辅食/成长相关 Redis（复用已有 invalidation 并补全） |
| 前端 | `setCurrentBaby` 写入 `profileMode=born`、`birthDate`、刷新 `weekNumber/dayInWeek` |
| 前端 | 广播事件 `baby-profile-changed`（新建常量），各 Tab `useDidShow` 监听后强制 `silent=false` 重拉 |
| 前端 | 关闭预产期专属页面栈；AI 会话可选提示「已切换为出生后模式，是否开启新对话」 |

### 5.4 切回预产期（保护规则，延续 V1）

- 无出生后业务记录：允许，二次确认。
- 有喂养/睡眠/生长/早教/辅食记录：禁止或强确认 + 说明数据风险（与 `baby-born-record.util` 对齐）。

### 5.5 出生日期校验（后端 DTO / `baby.service`）

| 规则 | 说明 |
| ---- | ---- |
| 上限 | `birthDate <= today`（服务器日期） |
| 与预产期关系 | **不**设置「不得早于预产期 - N 周」类硬性校验 |
| 下限 | 可与现有档案规则一致（如不得早于合理人类出生范围）；与「早产」场景不冲突 |
| 转出生后 | `expectedDate` 保留；周龄仅看 `birthDate` |

---

## 6. AI 模块（孕期预设）

### 6.1 模式识别

- `currentBaby.profileMode === 'due'` 或 `!birthDate && expectedDate` → 孕期模式。
- 顶部文案示例：`距离预产期还有 47 天 · 孕 33 周`（消费后端 `daysUntilDue` / `pregnancyWeek`）。

### 6.2 预设分类（替换出生后分类）

| key |  label | 示例问题（每类 4–6 条，按孕周可配置权重） |
| --- | ------ | -------------------------------------------- |
| `prenatal_body` | 身体感受 | 孕吐加重怎么办、腰酸正常吗、水肿要注意什么 |
| `prenatal_checkup` | 产检准备 | 大排畸前要准备什么、胎动怎么数、产检报告怎么看 |
| `prenatal_birth` | 待产分娩 | 待产包必备有哪些、破水怎么办、宫缩什么要去医院 |
| `prenatal_newborn` | 新生儿预习 | 出生后第一天喂养、黄疸科普、新生儿睡眠安全 |
| `prenatal_mood` | 情绪支持 | 孕期焦虑怎么缓解、家人可以怎么帮忙 |

### 6.3 服务端预设接口（已锁定）

**`GET /api/ai/preset-questions?babyId=`**

- 鉴权：登录用户，校验宝宝归属。
- 若 `profileMode=born`：返回现有出生后预设结构（可与现网前端配置对齐后迁 JSON）。
- 若 `profileMode=due`：返回孕期分类与问题列表；可按 `pregnancyWeek` 过滤或排序（内容包配置）。

响应建议：

```ts
interface AiPresetQuestionsView {
  profileMode: 'born' | 'due'
  babyLabel: string // 如「距离预产期还有 47 天 · 孕 33 周」
  categories: Array<{
    key: string
    label: string
    icon?: string
    questions: string[]
  }>
}
```

内容文件建议：`server/content/ai/ai-preset-questions.prenatal.json`（及可选 `born` 合并文件），`reviewStatus=approved` 方可下发。

前端：

- `PresetQuestionPanel` / `use-ai-assistant-page` **仅消费接口**，删除或废弃本地出生后写死表（出生后数据也建议逐步迁入 JSON，Phase 2 至少 due 必须走接口）。
- 进入 AI Tab / `useDidShow` 时拉取；`baby-profile-changed` 或切换宝宝后重新拉取。

### 6.4 输入框占位

`可以问孕期准备、产检、胎动、待产包、新生儿照护等问题`

### 6.5 安全

- 沿用孕期紧急词；命中不调用模型。
- 回答仍带免责声明；禁止诊断式「你应该」。
- `ai-prompt.service` 继续注入 `pregnancyWeek`、`daysUntilDue`、`expectedDate`。

---

## 7. 成长模块（Phase 2：孕期关注点 — 过渡方案）

> **状态**：§7 已在 `91bc680` 实现（`PrenatalGrowthPanel` + `prenatalConcerns`）。  
> **产品结论**：该方案不能满足「成长 = 胎儿估重工具」的预期；**Phase 3 以 §16 为准**，本节内容降级为次要「出生后预习」或折叠区。  
> 产品真源：`docs/due-date-mode-requirements.md` **§6.4.3**。

### 7.1 原则（Phase 2）

- **不**开放喂养/睡眠/出生后生长记录表单（保持 V1）。
- 将「空态」升级为 **孕期成长看板**（与出生后三 Tab UI 区分）。

### 7.2 预产期 UI 结构

```text
顶部：当前孕周 + 倒计时（与首页一致）
Tab 保留：喂养 | 睡眠 | 生长（名称可改为「预习」）

每个 Tab 内：
  - 本周关注点卡片列表（2–4 条，来自内容包）
  - 底部固定：出生后开启说明 + 「去填写出生日期」
```

### 7.3 内容来源

新增 `server/content/prenatal/prenatal-growth-concerns.by-week.json`：

```json
{
  "pregnancyWeek": 32,
  "feeding": [{ "title": "...", "body": "...", "aiPrompt": "..." }],
  "sleep": [...],
  "growth": [...]
}
```

或复用周详情 `sections` 中 `growth_preview` 类型字段，避免多文件重复（**推荐单周主文件聚合**）。

### 7.4 接口

扩展 `GET /api/growth/dashboard` 在 `mode=prenatal` 时返回：

```ts
prenatalConcerns: {
  pregnancyWeek: number
  feeding: ConcernCard[]
  sleep: ConcernCard[]
  growth: ConcernCard[]
}
```

---

## 8. 早教模块（胎教内容）

### 8.1 原则

- **本周计划 Tab**：展示胎教任务（非出生后周计划），**纯阅读**：无打卡、无完成勾选、无进度同步接口。
- **游戏库 Tab**：保持浏览；加入计划/打卡仍禁用。
- **我的计划 Tab**：空态说明出生后开启。

### 8.2 胎教内容包

新增 `server/content/prenatal/prenatal-early-edu.by-week.json`：

```json
{
  "pregnancyWeek": 20,
  "theme": "温柔声音与触摸",
  "activities": [
    {
      "code": "prenatal_edu_music_01",
      "title": "轻柔音乐 5 分钟",
      "durationMin": 5,
      "steps": ["选择舒缓音乐", "音量低于日常说话", "避免长时间高音量"],
      "safetyNote": "如有不适立即停止",
      "coverImage": "/assets/content/prenatal/..."
    }
  ],
  "sourceName": "..."
}
```

### 8.3 接口

扩展 `GET /api/education/weekly-plan` 在 `mode=due` 时：

```ts
{
  mode: 'due',
  prenatalPlan: {
    pregnancyWeek: number,
    theme: string,
    activities: PrenatalEduActivity[]
  },
  emptyState?: null  // 有胎教则不再仅 emptyState
}
```

### 8.4 详情页

- 胎教活动详情：新页 `pages/prenatal/prenatal-edu-detail` 或复用早教游戏详情壳。
- 底部**仅**「返回」或「去问 AI」；**禁止**「加入计划」「我们玩过啦」「标记完成」等任何写入型按钮。

---

## 9. 模式切换与状态管理（重点）

### 9.1 统一状态源

| 字段 | 来源 | 用途 |
| ---- | ---- | ---- |
| `profileMode` | 后端 `BabyListItem` / `BabyProfile` | 前端分支渲染 |
| `birthDate` / `expectedDate` | 档案 | 模式判定 |
| `pregnancyWeek` / `daysUntilDue` | 后端计算 | 孕期内容匹配 |
| `weekNumber` / `daysSinceBirth` | 出生后 | 出生后内容匹配 |

**禁止**前端自行推算孕周（仅展示后端字段）。

### 9.2 切换矩阵

| 操作 | 前端 | 后端 |
| ---- | ---- | ---- |
| 切换当前宝宝 | `resolveCurrentBaby` → 重拉各 Tab | - |
| 预产期 → 已出生 | 向导完成 → `baby-profile-changed` → 各页 `loadDashboard(false)` | 清 Redis + 返回新 `profileMode` |
| 已出生 → 预产期（允许时） | 同上 | 清 Redis；拒绝时有记录 |
| App 冷启动 | `readAuthSnapshot` 恢复 `currentBaby`；首页 `useDidShow` 拉 dashboard 校验 mode | - |

### 9.3 需改造的页面（监听 `baby-profile-changed`）

- `pages/index`（`use-home-page`）
- `pages/growth`（`use-growth-page`）
- `pages/early-edu`
- `pages/ai-assistant`
- `pages/growth/solid-food`（若当前宝宝为 due，展示孕期辅食科普页）

### 9.4 多宝宝场景

- 宝宝 A（due）与宝宝 B（born）切换时，必须清空上一宝宝的 `selectedWeek` / `selectedPregnancyWeek` 本地 state。
- AI 会话按 `babyId` 隔离；切换宝宝时提示是否新建会话。

---

## 10. 信息架构（Phase 2 增量）

```text
首页（due）
  ├─ 孕周导航 → 孕周详情页 [NEW]
  ├─ 三卡 → 孕周详情锚点 [NEW]
  ├─ 待产包（已有）
  └─ 转出生向导 [NEW]

成长（due）
  └─ Phase 2：孕期关注点 Tab [已交付]
  └─ Phase 3：胎儿估重 + B 超百分位 + 趋势 [§16]

早教（due）
  └─ 本周胎教列表 [NEW]
  └─ 游戏库（已有浏览）

AI（due）
  └─ 孕期预设分类 [NEW]

我的
  └─ 转出生入口 + 档案编辑（增强）
```

---

## 11. 验收标准（Phase 2 Done）

- [ ] 至少 **28–40 周** 内容完成差异化运营（非模板重复），带 `sourceName`
- [ ] 孕周详情页可从首页进入，锁定周行为符合规则
- [ ] 转出生向导完成后，首页/成长/早教/AI 均在 **一次操作内** 切换为出生后 UI，无脏缓存
- [ ] AI 孕期预设由 **`GET /api/ai/preset-questions`** 下发，≥ 5 类、每类 ≥ 4 题，且 `babyLabel` 展示孕期信息
- [x] 成长页预产期展示关注点（Phase 2 过渡，§7）
- [ ] **Phase 3**：成长页胎儿估重 + B 超百分位主路径（§16）
- [ ] 早教本周展示胎教活动 ≥ 1 条/周（28–40 周优先），且**无任何打卡/完成态**
- [ ] 转出生可填写早于预产期 3 周以上的生日并成功切换模式
- [ ] 冒烟文档 `due-date-mode-smoke-test.md` 增补 Phase 2 用例
- [ ] Mermaid：`首页数据加载流程`、`用户微信登录与宝宝创建流程` 补充预产期分支（与 `mermaid-spec-sync` 技能一致）

---

## 12. 详细开发 TodoList

> 建议迭代：**Sprint A（内容+详情）→ Sprint B（转场+状态）→ Sprint C（AI/成长/早教）**  
> 任务 ID 便于跟踪；`[P0]` 为必须，`[P1]` 可顺延。

### Sprint A：内容与孕周详情

| ID | 优先级 | 任务 | 产出/验收 |
| -- | ------ | ---- | --------- |
| A-01 | P0 | 扩展 `PrenatalWeekItem` 类型与 `prenatal-content.service` 校验 | 新字段可选、旧 JSON 不报错 |
| A-02 | P0 | 更新 `generate-prenatal-content.mjs` 输出新结构 | 脚本 README 说明运营流程 |
| A-03 | P0 | 运营润色 **36–40 周** JSON 并 `reviewStatus=approved` | 首页/详情文案明显不同周 |
| A-04 | P1 | 运营润色 **28–35 周** | 同上 |
| A-05 | P0 | 新建 `pages/prenatal/week-detail`（路由、样式、免责） | 可展示 sections + safetyTip |
| A-06 | P0 | 首页孕周点击：解锁周 → `navigateTo` 详情；锁定周 Toast | 不再仅 silent 刷新 dashboard |
| A-07 | P1 | 三卡增加「查看本周详情」入口 | 带当前 `pregnancyWeek` |
| A-08 | P1 | 详情页 `relatedActions`：跳转待产包 / AI（带 prompt） | 联调 `tab-navigation-intent` |
| A-09 | P1 | `GET /api/prenatal/weeks` 列表摘要（可选） | 供运营后台或自检 |

### Sprint B：转出生与状态治理

| ID | 优先级 | 任务 | 产出/验收 |
| -- | ------ | ---- | --------- |
| B-01 | P0 | 新建 `utils/baby-profile-changed.ts` 事件 + 各 Tab 订阅 | 切换档案后自动重拉 |
| B-02 | P0 | 新建 `pages/prenatal/birth-transition` 三步向导 | 填写生日（含早于预产期 3 周+）并保存成功 |
| B-02a | P0 | 后端放宽/明确 `birthDate` 校验：不限制早于预产期 | 早产场景用例通过 |
| B-03 | P0 | 后端 `baby.service` 更新档案时统一 `invalidateDueAndBornCaches(babyId)` | Redis key 文档化 |
| B-04 | P0 | 转场成功页 + 跳转首页/成长 | `expectedDate` 保留 |
| B-05 | P0 | 首页 `birthTransition` 按钮改向导优先，编辑页为次要入口 | UX 走通 |
| B-06 | P0 | `use-baby-edit` 保存出生后 `emitBabyProfileChanged` | 与向导同一套清理 |
| B-07 | P0 | 多宝宝切换：清空 `selectedWeek` / `selectedPregnancyWeek` | 无 A 宝孕周显示在 B 宝 |
| B-08 | P1 | 本地 `lastBirthPromptYmd` 控制超期提醒频次 | 每日最多 1 次 |
| B-09 | P1 | AI 切换宝宝后会话提示（可选新会话） | 无孕期上下文残留 |

### Sprint C：AI 孕期化

| ID | 优先级 | 任务 | 产出/验收 |
| -- | ------ | ---- | --------- |
| C-01 | P0 | 新增 `server/content/ai/ai-preset-questions.prenatal.json` + 读取服务 | 5 类孕期问题，带 `reviewStatus` |
| C-02 | P0 | `GET /api/ai/preset-questions`（Ai 模块 Controller + Service） | due/born 分支正确 |
| C-03 | P0 | 前端 `PresetQuestionPanel` 改调接口；移除 due 模式本地写死表 | 切换宝宝后预设更新 |
| C-04 | P0 | `babyLabel` 使用接口字段 | 展示倒计时+孕周 |
| C-05 | P1 | 出生后预设迁入 JSON（可选与现前端表对齐） | 统一运营入口 |
| C-06 | P1 | 核对 `ai-prompt.service` 孕期上下文 | 回答不越界 |

### Sprint D：成长模块孕期化

| ID | 优先级 | 任务 | 产出/验收 |
| -- | ------ | ---- | --------- |
| D-01 | P0 | 内容：在周 JSON 增加 `concerns` 或独立 concerns 文件 | 每周每 Tab ≥ 2 条 |
| D-02 | P0 | `growth.service` prenatal 分支返回 `prenatalConcerns` | 接口文档更新 |
| D-03 | P0 | 前端 `GrowthPage`：prenatal 时渲染 `PrenatalGrowthPanel` | 三 Tab 有内容 |
| D-04 | P1 | 关注点卡片「问 AI」带 prompt | 跳转 AI Tab |
| D-05 | P1 | 底部「宝宝已出生」入口链转出生向导 | 与 B-02 一致 |

### Sprint E：早教胎教

| ID | 优先级 | 任务 | 产出/验收 |
| -- | ------ | ---- | --------- |
| E-01 | P0 | 新增 `prenatal-early-edu.by-week.json` + 读取服务 | 28–40 周有数据 |
| E-02 | P0 | `education.service` due 模式返回 `prenatalPlan` | weekly-plan 不再仅 emptyState |
| E-03 | P0 | `WeeklyPlanTab` 渲染胎教列表 UI（只读） | 步骤+安全提示；无打卡控件 |
| E-04 | P1 | 胎教详情页（只读） | 无任何写入型按钮 |
| E-05 | P1 | 封面图 CDN 路径约定 `assets/content/prenatal/edu/` | README 说明 |

### Sprint F：测试与文档

| ID | 优先级 | 任务 | 产出/验收 |
| -- | ------ | ---- | --------- |
| F-01 | P0 | 更新 `due-date-mode-smoke-test.md` Phase 2 用例 | 可手工走通 |
| F-02 | P0 | 更新 `due-date-mode-requirements.md` 文首「当前状态」 | 与实现一致 |
| F-03 | P1 | 同步 `mermaid/` 流程图 | 与代码一致 |
| F-04 | P1 | `server/src/modules/prenatal/readme.md` 增补 Phase 2 API | 模块文档 |

---

## 13. 风险与依赖

| 风险 | 缓解 |
| ---- | ---- |
| 1–40 周全文运营工作量大 | 分批次；首页摘要先差异化，详情可后补 |
| 模式切换遗漏某个 Tab | `baby-profile-changed` 统一事件 + 冒烟清单 |
| 胎教无素材 | 第一版纯文字步骤；图示复用 NutUI 插画或 CDN 占位 |
| AI 预设与后端上下文不一致 | 联调用例：due 宝宝问「辅食计划」应引导出生后 |

---

## 14. 建议执行顺序（给研发）

```mermaid
flowchart LR
  A[A 内容+详情] --> B[B 转场+状态]
  B --> C[C AI 预设]
  B --> D[D 成长关注点]
  B --> E[E 胎教]
  C --> F[F 测试文档]
  D --> F
  E --> F
  B --> G[G 胎儿估重]
  G --> F
```

1. Phase 2：**A → B → C/D/E → F**（已基本完成，见 `91bc680`）。
2. **Phase 3 优先 Sprint G（§16）**：补齐预产期成长「胎儿估重 + B 超百分位」，替换用户感知的「无内容」。
3. G 与孕周 JSON 运营可并行；标准表与公式须先过单测再联调 UI。

---

## 15. 产品决策记录（已确认）

以上四项已于 2026-05-29 确认并写入本文 **§1.2**，开发按第 12 节 Todo 执行，无需再阻塞评审。

| # | 议题 | 决策 | 日期 |
| - | ---- | ---- | ---- |
| 5 | 预产期成长模块核心能力 | **胎儿估重 + B 超百分位**（参考孕算/孕生通），关注点卡片降为次要；不输出诊断结论 | 2026-05-29 |
| 6 | 生长标准数据来源 | 第一版采用**中国胎儿生长参考**公开数据 + Hadlock 公式；注明来源，不做 INTERGROWTH 切换 | 2026-05-29 |
| 7 | 转出生后孕期 B 超记录 | **只读归档**，不可再新增；出生后成长恢复 WHO 曲线与喂养/睡眠记录 | 2026-05-29 |

---

## 16. Phase 3：孕期胎儿生长估重（成长模块核心）

### 16.1 背景与问题

- **用户反馈**：预产期模式下进入「成长」，感觉「没有内容」——现有三 Tab 科普卡片与「生长」语义不匹配，缺少产检场景下最常用的 **估重 + 百分位**。
- **对标**：孕算、孕生通等工具的核心路径为：录入孕周 + B 超径线 → 估算体重 → 对照同孕周曲线给百分位 → 多次记录看趋势。
- **与出生后成长的关系**：出生后仍使用 WHO 婴幼儿生长曲线；预产期阶段使用**胎儿**生物测量标准，二者数据模型与 UI 分离。

### 16.2 产品目标

| 目标 | 说明 |
| ---- | ---- |
| G1 孕周参考 | 无 B 超时也能看到「当前孕周胎儿体重常见参考区间」 |
| G2 B 超估重 | 录入 BPD/AC/FL/HC（mm），服务端算 EFW（g） |
| G3 百分位 | 体重与各径线分别给出 P 值；P10–P90 为科普「常见区间」 |
| G4 趋势 | 多次产检记录列表 + 体重趋势图（径线图 P1） |
| G5 合规 | 固定免责 + 误差说明；异常区间仅建议「与产检医生沟通」 |

### 16.3 非目标

- 不判断 FGR、巨大儿、畸形等临床结论。
- 不替代医院超声报告与医嘱。
- 不支持双胎专用曲线、多胎修正。
- 不提供营养处方、用药剂量、分娩方式建议。
- 不因百分位自动触发 AI emergency（除非用户自行输入紧急症状）。

### 16.4 用户故事

1. **首次进入**：看到当前孕周 32+3、本周参考体重约 1700–2100 g（P10–P90），下方「添加 B 超数据」。
2. **录入大排畸报告**：填写检查日、BPD 78、AC 250、FL 52 → 得到 EFW 约 1450 g、体重 P38；BPD P42、AC P35…
3. **复查对比**：36 周再录一条，列表与曲线看到体重上升趋势。
4. **转出生**：填写生日后成长 Tab 变为喂养/睡眠/生长；历史 B 超记录在「孕期记录」只读查看（入口 P1：我的-档案或生长页顶部链接）。

### 16.5 页面与交互

#### 16.5.1 路由

| 页面 | 路径建议 | 说明 |
| ---- | -------- | ---- |
| 成长首页（预产期） | 复用 `pages/growth/index`，`mode=prenatal` 渲染新面板 | 默认胎儿生长视图 |
| 添加/编辑 B 超 | `pages/growth/prenatal-ultrasound-edit/index` | 表单 + 实时预览（可选 P1） |
| 记录详情 | `pages/growth/prenatal-ultrasound-detail/index` | 完整百分位 + 公式说明 |
| 趋势图 | `pages/growth/prenatal-ultrasound-trend/index` 或内嵌 | ≥2 条记录 |

#### 16.5.2 成长 Tab（预产期）布局

```text
┌─────────────────────────────────────┐
│ 孕 32 周 +3 天 · 距预产期 56 天      │
├─────────────────────────────────────┤
│ [胎儿生长]  [出生后预习]  (Tab)      │  ← Phase 3 建议收敛为 2 Tab
├─────────────────────────────────────┤
│ 本周参考体重（P10 – P90）            │
│ ████████░░  约 1700 – 2100 g        │
├─────────────────────────────────────┤
│ 最近一次（有则展示）                  │
│ 估重 1856 g · 体重 P45              │
│ BPD P48 · AC P41 · FL P52           │
│ [查看详情]                          │
├─────────────────────────────────────┤
│ [ + 添加 B 超记录 ]                  │
├─────────────────────────────────────┤
│ 历史记录 · 生长趋势                  │
├─────────────────────────────────────┤
│ 免责 + 误差说明                      │
│ [ 宝宝已出生 · 去填写出生日期 ]       │
└─────────────────────────────────────┘
```

「出生后预习」Tab：承载原 `prenatalConcerns`（喂养/睡眠科普），每类 1–2 卡即可。

#### 16.5.3 表单字段与交互

见 V1 文档 `§6.4.3` 录入表；补充：

- 支持从相册识别 B 超报告（**非目标 P3**，第一版纯手填）。
- 保存前若缺少 AC/FL：仍可保存径线，结果页说明「参数不足，无法估算体重，仅展示径线百分位」。
- 删除记录需二次确认。

#### 16.5.4 结果展示组件

| 组件 | 内容 |
| ---- | ---- |
| 体重主卡 | EFW（g / 可选 kg 展示）、体重百分位数字 + 横向百分位条（标 P10、P50、P90） |
| 径线网格 | 2×2：BPD / AC / FL / HC，每项 mm + Pxx |
| 公式说明 | 折叠区：本次使用的公式名、参考文献简述 |
| 科普解读 | 按 P 区间模板文案（非诊断） |
| 行动 | 「去问 AI」：`efw 与百分位科普` 类 prompt；「保存」返回列表 |

### 16.6 计算逻辑（服务端）

#### 16.6.1 孕周

- 主口径：`computeDueDateStatus(expectedDate)` → `pregnancyWeek` + `pregnancyDayInWeek`。
- 记录上的孕周：默认 `检查日期` 对应孕周；用户修改后以用户为准（写入 `pregnancyWeek` / `pregnancyDay` 字段）。

#### 16.6.2 EFW 公式（第一版）

| 优先级 | 条件 | 公式 |
| ------ | ---- | ---- |
| 1 | AC + FL + (BPD 或 HC) | Hadlock III（与孕生通说明一致） |
| 2 | AC + FL | Hadlock II |
| 3 | BPD + AC | Shepard |
| — | 仅单径线 | 不计算 EFW，仅径线百分位 |

实现放在 `server/src/modules/growth/utils/fetal-weight.util.ts`（新建），单元测试覆盖边界参数。

#### 16.6.3 百分位

- 标准表：`server/content/prenatal/fetal-growth-standards.zh.json`（按孕周 + 性别可选 + 指标分位数表）。
- 插值：孕周为小数（周+天/7）时在相邻周之间线性插值。
- 输出：`percentile` 0–100 整数；展示为 `P{n}`。
- 可选返回 `zScore` 供后续扩展，前端第一版可不展示。

#### 16.6.4 本周参考区间（无 B 超）

- 从标准表读取当前孕周 `weight` 的 P10、P50、P90（或 P3–P97 配置项），在 dashboard 直接下发。

### 16.7 数据模型

```text
prenatal_ultrasound_records
  id, baby_id, user_id (created_by)
  exam_date (date)
  pregnancy_week (int), pregnancy_day (int 0-6)
  bpd_mm, ac_mm, fl_mm, hc_mm (decimal nullable)
  efw_grams (int nullable)
  efw_percentile, bpd_percentile, ac_percentile, fl_percentile, hc_percentile (smallint nullable)
  formula_code (varchar)
  note (varchar nullable)
  created_at, updated_at
```

- 索引：`(baby_id, exam_date)` 唯一。
- 仅当 `baby.birthDate IS NULL AND baby.expectedDate IS NOT NULL` 允许 POST。
- 转出生后 POST 返回 400，GET 仍允许。

### 16.8 接口契约

**扩展** `GET /api/growth/dashboard`（`mode=prenatal`）：

```ts
prenatalGrowth: {
  pregnancyWeek: number
  pregnancyDay: number
  referenceWeight: { p10Grams: number; p50Grams: number; p90Grams: number }
  latestRecord: PrenatalUltrasoundRecordView | null
  recordCount: number
}
// prenatalConcerns 可保留但降为可选，前端默认不展示在三 Tab 主路径
```

**新增** CRUD：`/api/growth/baby/:babyId/prenatal-ultrasound-records`（见 V1 §6.4.3 表）。

响应 `PrenatalUltrasoundRecordView` 含展示用字符串、百分位、公式 code。

### 16.9 前端改造要点

| 项 | 说明 |
| -- | ---- |
| 新组件 | `PrenatalFetalGrowthPanel` 替换或包裹 `PrenatalGrowthPanel` 主区 |
| API | `client/src/api/growth.ts` 增加 types + CRUD |
| 游客 | 示例记录 + 登录后写入 |
| 缓存 | 保存记录后 `emitBabyProfileChanged` 非必须；刷新 dashboard 即可 |
| 样式 | 百分位条、孕周参考卡与预产期首页暖色一致 |

### 16.10 验收标准

- [ ] 预产期用户打开成长 Tab，**默认有「本周参考体重」**，不依赖是否录过 B 超。
- [ ] 录入 AC+FL（+ 可选 BPD/HC）后展示 EFW 与体重百分位条，径线百分位与录入项一致。
- [ ] ≥2 条记录可查看体重趋势；删除后列表与图更新。
- [ ] 全链路固定免责声明；文案无诊断结论。
- [ ] 转出生后不能再新增 B 超记录；出生后三 Tab 与 WHO 曲线正常。
- [ ] 单元测试：Hadlock 样例与百分位插值与参考计算器偏差在约定范围内（用公开样例锁定）。

### 16.11 开发 Todo（Sprint G）

| ID | 优先级 | 任务 | 产出 |
| -- | ------ | ---- | ---- |
| G-01 | P0 | `fetal-growth-standards.zh.json` + 来源说明 `sources.md` | 可查询 P10–P90 |
| G-02 | P0 | `fetal-weight.util.ts` + Jest | Hadlock / Shepard |
| G-03 | P0 | 实体 + 迁移 `prenatal_ultrasound_records` | TypeORM |
| G-04 | P0 | Growth CRUD API + dashboard 扩展 | 接口可用 |
| G-05 | P0 | `PrenatalFetalGrowthPanel` + 表单/详情页 | 小程序主路径 |
| G-06 | P1 | 趋势图页 | 体重曲线 |
| G-07 | P1 | 「出生后预习」Tab 迁入 concerns | 降级原三 Tab |
| G-08 | P1 | 更新冒烟文档 + `growth/readme.md` | 可手工验收 |
| G-09 | P1 | mermaid：成长 dashboard 预产期分支 | spec-sync |

### 16.12 风险

| 风险 | 缓解 |
| ---- | ---- |
| 标准表版权与准确性 | 仅引用公开发表数据并标注来源；版本号 `contentVersion` |
| 与医院报告百分位不一致 | 结果页说明算法与人群差异 |
| 用户焦虑 | 中性文案 + 引导医生沟通，不做红色恐吓 |
| 实现复杂度高 | Sprint G 与运营内容解耦，先打通 28–40 周标准表 |

### 16.13 建议排期

- Phase 2 其余项已交付后，**优先 Sprint G**，再考虑孕周 JSON 运营加厚。
- G-01～G-05 为可对外演示最小闭环。
