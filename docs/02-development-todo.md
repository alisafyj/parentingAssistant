# 小周育儿 · 开发任务看板

> 维护说明：实现或验收后更新「状态」列；优先级 P0 > P1 > P2。  
> 真源：PRD `01-prd.md`、流程图 `mermaid/`、设计稿（早教三 Tab）。

## 状态定义

| 状态 | 含义 |
|------|------|
| **待办** | 未开始或阻塞中 |
| **已完成** | 代码已落地，尚未跑通测试 |
| **已测试** | 本地/CI 测试或手工冒烟通过 |
| **已通过** | 与 PRD/设计对齐验收，可合并或已合并主流程 |

## 优先级定义

| 优先级 | 含义 |
|--------|------|
| **P0** | 当前迭代必须完成，阻塞联调或上线 |
| **P1** | 体验增强，可在 P0 后迭代 |
| **P2** | 远期或依赖外部资源 |

---

## 一、全局基建与规范（组件拆分）

| ID | 任务 | 优先级 | 状态 | 备注 |
|----|------|--------|------|------|
| G-01 | Client 接入 Vitest（`vitest.config.ts`、`npm run test`） | P0 | 已通过 | `pool: forks` |
| G-02 | 目录规范：`components/base`、`business`、`pages/*/hooks|utils|components` | P0 | 已通过 | |
| G-03 | 成长页拆分：`utils` + 单测 + `useGrowthPage` + 子组件 + 瘦身 `index.tsx` | P0 | 已通过 | 含 `readme.md` |
| G-04 | 首页拆分：`useHomePage` + `WeekNavStrip` / `HomeContentCards` + `home-ui.spec` | P0 | 已通过 | 含 `readme.md` |
| G-05 | 创建宝宝页拆分：`calendar` 工具 + `useBabyCreate` + Step 组件 | P0 | 已通过 | |
| G-06 | 欢迎页拆分：`useWelcomeLogin` + `LegalBody` / `LegalSheet` | P0 | 已通过 | |
| G-07 | `BabyStatusBar` 迁至 `components/business/baby-status-bar` | P0 | 已通过 | 旧路径 re-export |
| G-08 | 服务端 `growth` 工具函数拆分 + Jest spec | P0 | 已通过 | `growth-date/format/chart.util` |

---

## 二、早教模块 · 产品决策（已确认 ✅）

> 确认日期：2026-05-20。以下决策作为 P0 实现真源，与 PRD 冲突时以本表为准并回写 PRD/mermaid。

| ID | 议题 | 最终决策 | 状态 |
|----|------|----------|------|
| D-01 | 能力地图是否 P0 | **P0 简化进度条**（已互动数/计划数）；星级算法 → P1-01 | 已通过 |
| D-02 | 本周计划布局 | **P0 按「今天 / 本周其余 / 周末」**；周一多卡模板 → P1-02 | 已通过 |
| D-03 | 游戏库能力筛选 | **P0 单选**；**多选 → P1-03** | 已通过 |
| D-04 | 我的计划顶栏 | **A：三 Tab 统一 `BabyStatusBar`** | 已通过 |
| D-05 | 完成态字段 | **`PlanStatus` + `game_log`**；同步更新 mermaid（E-00） | 已通过 |
| D-06 | games 种子数据 | **P0 必须含 seed**（S-08） | 已通过 |
| D-07 | 周主题文案 | **周龄映射表**（后端常量或配置模块，非运营后台） | 已通过 |
| D-08 | 首页联动 | **P0 打通**今日游戏推荐 + 便签（X-01～X-03） | 已通过 |

### P0 实现要点（摘自上表）

- 本周计划：`WeekThemeCard` 读周龄映射；`SkillProgressRow` 仅展示简化进度；`DailyPlanSection` 分今天/周末区。
- 游戏库：月龄横滑 + **能力单选** Chip；书签表示已加入计划。
- 我的计划：与 Tab1/2 相同顶栏；周历 + 三态卡片；底 CTA 去本周计划。
- 数据流：加入 → `joined`；玩过啦 → `interacted` + 写 `game_logs`；首页读当日未互动计划。

---

## 三、早教模块 · 规范与图码（P0）

| ID | 任务 | 优先级 | 状态 | 备注 |
|----|------|--------|------|------|
| E-00 | 更新 `mermaid/早教本周计划生成与进度更新.mermaid`（`PlanStatus` / `game_log`） | P0 | 已测试 | D-05 已确认；education 单测通过 |
| E-00b | 更新 `diagram-catalog.md` 索引（如有新图） | P0 | 待办 | |
| E-00c | 周主题「周龄映射表」常量（如 `week-theme.config.ts`） | P0 | 已测试 | D-07；`week-theme.config.spec.ts` 通过 |
| E-01 | 新增 `docs` 本看板并随迭代维护 | P0 | 已完成 | 本文档 |
| E-02 | 新增 `pages/early-edu/readme.md`（目录、接口、状态机） | P0 | 已测试 | 写入 D-01～D-08 决策 |

---

## 四、早教模块 · 后端（P0）

| ID | 任务 | 优先级 | 状态 | 备注 |
|----|------|--------|------|------|
| S-01 | 新建 `education` NestJS 模块（module / controller / service） | P0 | 已测试 | `npm run build` 通过 |
| S-02 | `GET /api/education/weekly-plan` 本周计划（生成 + Redis 缓存） | P0 | 已测试 | 对齐 mermaid |
| S-03 | `GET /api/education/games` 游戏库列表（月龄、模块、搜索、分页） | P0 | 已测试 | 游客可读 |
| S-04 | `GET /api/education/games/:id` 游戏详情 | P0 | 已测试 | |
| S-05 | `GET /api/education/my-plan` 某日计划清单 | P0 | 已测试 | |
| S-06 | `POST .../plans/:id/join` 加入我的计划 | P0 | 已测试 | `status=joined` |
| S-07 | `POST .../plans/:id/interact` 我们玩过啦 → `game_log` | P0 | 已测试 | `status=interacted` |
| S-08 | `games` 种子数据（5 模块 × 多周龄示例） | P0 | 已测试 | D-06 已确认，P0 必做 |
| S-09 | 周计划生成：按周龄每模块取 1 游戏写入 `plans` | P0 | 已测试 | `plan_type=weekly`；按天排期（D-02） |
| S-12 | 周主题映射：接口返回 `weekNumber` + `themeTitle` + `themeDesc` | P0 | 已测试 | D-07 周龄映射表 |
| S-10 | 后端单测：周计划生成 / 状态流转纯函数 | P0 | 已测试 | education 3 个 spec 通过 |
| S-11 | `POST .../plans/:id/skip` 跳过计划 | P1 | 待办 | |

---

## 五、早教模块 · 前端骨架（P0）

| ID | 任务 | 优先级 | 状态 | 备注 |
|----|------|--------|------|------|
| F-01 | `pages/early-edu` 目录骨架：`constants` / `types` / `hooks` | P0 | 已测试 | |
| F-02 | `EarlyEduTabs` + 三 Tab 切换容器 `index.tsx` | P0 | 已测试 | |
| F-03 | 三 Tab 统一顶栏 `BabyStatusBar` | P0 | 已测试 | D-04：A |
| F-04 | `api/education.ts` 请求封装与类型 | P0 | 已测试 | |
| F-05 | 游客：游戏库可浏览；本周/我的计划空态 + 登录拦截 | P0 | 已测试 | PRD 2.3.3 |
| F-06 | 共享 `GameDetailSheet`（详情浮层） | P0 | 已测试 | |
| F-07 | 共享 `PlayedFeedbackModal`（备注；拍照 P1） | P0 | 已测试 | |
| F-08 | 共享 `GuestLoginSheet` 或复用全局登录引导 | P0 | 已测试 | 复用登录弹窗文案：制定专属游戏计划 |

---

## 六、早教 Tab1 · 本周计划（P0）

| ID | 任务 | 优先级 | 状态 | 备注 |
|----|------|--------|------|------|
| W-01 | `useWeeklyPlan` Hook（拉取、刷新、错误态） | P0 | 已测试 | 合并在 `useEarlyEduPage` |
| W-02 | `WeekThemeCard` 周主题条 | P0 | 已测试 | 数据来自 S-12 / 周龄映射表 |
| W-03 | `SkillProgressRow` 简化进度条（非星级） | P0 | 已测试 | D-01 |
| W-04 | `DailyPlanSection`：今天 + 副卡 + 周末占位 | P0 | 已测试 | D-02 |
| W-05 | 卡片 `+` 加入计划、点击开详情 | P0 | 已测试 | |
| W-06 | 「今天试试这个」跳转详情/高亮当日主打 | P0 | 已测试 | |
| W-07 | `utils/plan-status-ui.spec.ts` | P0 | 已测试 | client 单测通过 |

---

## 七、早教 Tab2 · 游戏库（P0）

| ID | 任务 | 优先级 | 状态 | 备注 |
|----|------|--------|------|------|
| L-01 | `useGameLibrary` Hook（筛选、搜索、分页） | P0 | 已测试 | 合并在 `useEarlyEduPage` |
| L-02 | `GameLibraryHeader` + 搜索框 | P0 | 已测试 | |
| L-03 | `AgeFilterStrip` 月龄横滑 | P0 | 已测试 | |
| L-04 | `ModuleFilterChips` 能力筛选（**P0 单选**） | P0 | 已测试 | D-03；多选见 P1-03 |
| L-05 | `GameGrid` + `GameLibraryCard` 双列列表 | P0 | 已测试 | |
| L-06 | 书签态（已加入计划）展示 | P0 | 已测试 | 由 weekly plans 本地叠加 |
| L-07 | `utils/age-range.spec.ts` | P0 | 已测试 | client 单测通过 |

---

## 八、早教 Tab3 · 我的计划（P0）

| ID | 任务 | 优先级 | 状态 | 备注 |
|----|------|--------|------|------|
| M-01 | `useMyPlan` Hook（选日、拉清单） | P0 | 已测试 | 合并在 `useEarlyEduPage` |
| M-02 | `WeekCalendarStrip` 周一至周日 | P0 | 已测试 | |
| M-03 | `MyPlanGameCard` 三态：已完成 / 待互动 / 开始互动 | P0 | 已测试 | |
| M-04 | 底栏 CTA「去本周计划」 | P0 | 已测试 | |
| M-05 | 空状态 + 游客引导 | P0 | 已测试 | |
| M-06 | 顶栏与 Tab1/2 一致（`BabyStatusBar`） | P0 | 已测试 | D-04：A；无独立 Profile 头 |

---

## 九、早教模块 · 联调与验收（P0）

| ID | 任务 | 优先级 | 状态 | 备注 |
|----|------|--------|------|------|
| T-01 | `npm run test`（client 早教 utils spec） | P0 | 已测试 | 24 tests passed |
| T-02 | `npm run build:weapp` 编译通过 | P0 | 已测试 | 构建通过 |
| T-03 | `npm test`（server education spec） | P0 | 已测试 | 8 tests passed |
| T-04 | 真机/开发者工具：三 Tab 冒烟 | P0 | 待办 | 步骤见 `docs/early-edu-smoke-test.md` |
| T-05 | 加入计划 → 我的计划可见 | P0 | 待办 | 同上 |
| T-06 | 玩过啦 → 状态变已互动 + 列表样式 | P0 | 待办 | 同上 |
| T-07 | 游客仅游戏库、写操作拦截 | P0 | 待办 | 同上 |

---

## 十、跨模块联动（P0 / P1）

| ID | 任务 | 优先级 | 状态 | 备注 |
|----|------|--------|------|------|
| X-01 | 首页「本周游戏推荐」读当日计划 | P0 | 已测试 | D-08；`home.service` |
| X-02 | 首页今日便签展示未互动游戏 | P0 | 已测试 | D-08 |
| X-03 | 打卡后刷新首页 / 早教 Redis 缓存 | P0 | 已测试 | D-08 |
| X-04 | 成长时光轴写入 `game_log` 摘要 | P1 | 待办 | PRD 7.4 |
| X-05 | 周报统计早教互动 | P1 | 待办 | |
| X-06 | 满 1 岁：本周计划 Tab 变提示页 | P1 | 待办 | PRD 9.2 |
| X-07 | 预产期模式早教边界 | P2 | 待办 | |

---

## 十一、早教模块 · P1 增强

| ID | 任务 | 优先级 | 状态 | 备注 |
|----|------|--------|------|------|
| P1-01 | 能力地图：星级 + 真实进度算法 | P1 | 待办 | 设计图完整版 |
| P1-02 | 周一 3–4 卡 +「一键添加全部到我的计划」 | P1 | 待办 | PRD 7.2 |
| P1-03 | 游戏库能力**多选**筛选 | P1 | 待办 | D-03 确认延后 |
| P1-04 | 打卡弹窗：拍照上传 | P1 | 待办 | |
| P1-05 | `POST .../plans/:id/skip` 前端入口 | P1 | 待办 | |
| P1-06 | 详情浮层：视频/GIF、进阶变体 | P1 | 待办 | |
| P1-07 | 模块展示名映射表（感官认知 ↔ cognitive）运营可配 | P1 | 待办 | |

---

## 十二、AI 助手模块 · 产品决策（已确认 ✅）

> 确认日期：2026-05-21。以下决策作为 AI 助手 P0 实现真源，与 PRD 冲突时以本表为准并回写 PRD/mermaid。
> 安全说明：DeepSeek API Key 仅允许写入本地/部署环境变量，禁止写入代码、文档、提交记录或前端包。

| ID | 议题 | 最终决策 | 状态 |
|----|------|----------|------|
| AI-D-01 | P0 是否接真实 AI 服务 | **接入 DeepSeek API**；Key 通过服务端环境变量注入 | 已通过 |
| AI-D-02 | 工具箱范围 | **P0 仅展示入口**；点击提示「即将上线」 | 已通过 |
| AI-D-03 | 历史记录形态 | **独立页面**：`pages/ai-assistant/history/index` | 已通过 |
| AI-D-04 | AI 回复展示 | **通用结构化分段卡片**：`answerType + sections + followUps`，按症状/建议/方法/知识类问题动态展示标题 | 已通过 |
| AI-D-05 | 语音功能 | **P0 不做语音识别**；底部麦克风按钮作为占位或禁用态 | 已通过 |
| AI-D-06 | 紧急就医卡片 | **需要拨打电话入口**；命中紧急围栏后展示全屏警告卡片 + 拨打电话按钮 | 已通过 |

### P0 实现要点（摘自上表）

- DeepSeek 调用只发生在服务端；前端不得持有 API Key。
- AI 回复必须由后端返回可渲染的结构化字段，前端按通用 sections 卡片展示，不依赖自由文本解析。
- 历史记录独立成页，支持会话列表、分组展示、点击进入、左滑删除。
- 工具箱、语音、图片分析均不进入 P0 主链路；只保留入口或占位态。
- 安全围栏优先级高于 AI 调用：命中紧急词时不调用 DeepSeek，不生成任何 AI 内容。

---

## 十三、AI 助手模块 · 规范与图码（P0）

| ID | 任务 | 优先级 | 状态 | 备注 |
|----|------|--------|------|------|
| AI-G-01 | 新增 `mermaid/AI助手会话与安全围栏流程.mermaid` | P0 | 已完成 | 覆盖新对话、发送、前后端安全检查、DeepSeek 调用、历史保存 |
| AI-G-02 | 更新 `mermaid/实体关系图.mermaid` | P0 | 已完成 | 补 `AISession`、`AIMessage` 及 USER/BABY 关系 |
| AI-G-03 | 更新 `mermaid/系统整体技术架构图.mermaid` | P0 | 已完成 | 标注 DeepSeek 作为 AI 服务提供方 |
| AI-G-04 | 更新 diagram catalog 索引 | P0 | 已完成 | 已新增 AI 流程图条目 |
| AI-G-05 | 新增 `pages/ai-assistant/readme.md` | P0 | 已完成 | 页面结构、状态机、接口、安全围栏、游客态 |
| AI-G-06 | 新增 `server/src/modules/ai/readme.md` | P0 | 已完成 | 模块职责、接口、实体、DeepSeek 配置、安全策略 |

---

## 十四、AI 助手模块 · 后端（P0）

| ID | 任务 | 优先级 | 状态 | 备注 |
|----|------|--------|------|------|
| AI-S-01 | 新建 `ai` NestJS 模块 | P0 | 已测试 | `module/controller/service`，按 feature module 组织 |
| AI-S-02 | 配置 DeepSeek 服务端环境变量 | P0 | 已测试 | 支持 `DEEPSEEK_API_KEY`、`DEEPSEEK_BASE_URL`、`DEEPSEEK_MODEL`；未硬编码 Key |
| AI-S-03 | 新增 `AISession` 实体与枚举 | P0 | 已测试 | 会话标题、状态、宝宝、用户、最后消息时间 |
| AI-S-04 | 新增 `AIMessage` 实体与枚举 | P0 | 已测试 | role、结构化内容、safetyFlag、metadata |
| AI-S-05 | `POST /api/ai/sessions` 新建会话 | P0 | 已测试 | 点击「+ 新对话」创建独立线程 |
| AI-S-06 | `GET /api/ai/sessions` 会话列表 | P0 | 已测试 | 支持分页，按更新时间倒序 |
| AI-S-07 | `GET /api/ai/sessions/:id` 会话详情 | P0 | 已测试 | 返回完整消息列表 |
| AI-S-08 | `DELETE /api/ai/sessions/:id` 删除会话 | P0 | 已测试 | 历史页左滑删除 |
| AI-S-09 | `POST /api/ai/sessions/:id/messages` 发送消息 | P0 | 已测试 | 安全检查 → 保存用户消息 → 调用 DeepSeek → 保存 AI 回复 |
| AI-S-10 | 安全围栏服务 `AiSafetyService` | P0 | 已测试 | 育儿期/孕期紧急词、临近匹配、后端兜底 |
| AI-S-11 | 紧急响应标准化 | P0 | 已测试 | `{ flag: "emergency", message, phone }`；不调用 DeepSeek |
| AI-S-12 | 通用结构化 Prompt 与输出约束 | P0 | 已测试 | 强制 JSON 结构：answerType/sections/followUps，保留风险提示与权威来源 |
| AI-S-13 | DeepSeek Provider 封装 | P0 | 已测试 | 超时、错误映射、日志脱敏 |
| AI-S-14 | 24 小时会话断开规则 | P0 | 已测试 | 超时后切断上下文并提示新上下文 |
| AI-S-15 | 游客/鉴权策略 | P0 | 已测试 | 发送、历史、删除均需登录；冷启动内容可前端静态展示 |
| AI-S-16 | 后端单测 | P0 | 已测试 | AI 后端 4 suites / 9 tests passed；server build passed |

---

## 十五、AI 助手模块 · 前端主聊天页（P0）

| ID | 任务 | 优先级 | 状态 | 备注 |
|----|------|--------|------|------|
| AI-F-01 | `pages/ai-assistant` 目录拆分 | P0 | 已测试 | `components/hooks/constants/types/utils` |
| AI-F-02 | 主页面固定布局 | P0 | 已测试 | 顶部固定、内容区滚动、底部输入栏固定、TabBar 固定 |
| AI-F-03 | 顶部栏实现 | P0 | 已测试 | `+ 新对话`、标题、工具箱入口、历史记录入口 |
| AI-F-04 | 工具箱入口占位 | P0 | 已测试 | 点击提示「即将上线」 |
| AI-F-05 | 冷启动欢迎气泡 | P0 | 已测试 | 结合宝宝周龄/预产期模式展示 |
| AI-F-06 | 预设问题分类 | P0 | 已测试 | 喂养/睡眠/早教/便便皮肤/健康护理 |
| AI-F-07 | 预设问题更多/收起 | P0 | 已测试 | 默认 3 条，展开 6 条 |
| AI-F-08 | 首问后折叠引导区 | P0 | 已测试 | 显示「还想了解别的？换个问题 →」 |
| AI-F-09 | 消息列表组件 | P0 | 已测试 | 用户气泡、AI 气泡、加载态 |
| AI-F-10 | 通用结构化回答卡片 | P0 | 已测试 | 按 sections 动态渲染分段标题，并兼容旧五段式历史消息 |
| AI-F-11 | 追问按钮组件 | P0 | 已测试 | 点击后直接发送 |
| AI-F-12 | 底部输入栏 | P0 | 已测试 | 文本输入 + 发送；麦克风仅占位/禁用 |
| AI-F-13 | 前端紧急词预检 | P0 | 已测试 | 命中后不发请求，直接展示急诊卡片 |
| AI-F-14 | 全屏紧急就医卡片 | P0 | 已测试 | 红色警告、免责说明、拨打电话入口 |
| AI-F-15 | 游客态登录拦截 | P0 | 已测试 | 点击问题/输入/历史均引导登录 |
| AI-F-16 | `api/ai.ts` 请求封装与类型 | P0 | 已测试 | 对齐统一请求封装 |

---

## 十六、AI 助手模块 · 历史记录页（P0）

| ID | 任务 | 优先级 | 状态 | 备注 |
|----|------|--------|------|------|
| AI-H-01 | 新增 `pages/ai-assistant/history/index` | P0 | 已测试 | 独立页面 |
| AI-H-02 | 历史页顶部栏 | P0 | 已测试 | 返回、标题、搜索图标；搜索 P1 仅展示图标 |
| AI-H-03 | 会话列表分组 | P0 | 已测试 | 今天/昨天/更早 |
| AI-H-04 | 会话卡片组件 | P0 | 已测试 | 头像、标题、摘要、时间、箭头 |
| AI-H-05 | 点击进入会话详情 | P0 | 已测试 | 复用主聊天页加载 sessionId |
| AI-H-06 | 左滑删除 | P0 | 已测试 | 对齐设计图；调用删除接口 |
| AI-H-07 | 空状态与加载态 | P0 | 已测试 | 无历史时引导发起新对话 |

---

## 十七、AI 助手模块 · 联调与验收（P0）

| ID | 任务 | 优先级 | 状态 | 备注 |
|----|------|--------|------|------|
| AI-T-01 | `npm run build:weapp` 编译通过 | P0 | 已测试 | Client 构建通过 |
| AI-T-02 | Client 单测 | P0 | 已测试 | AI 前端 2 suites / 5 tests passed |
| AI-T-03 | Server 单测 | P0 | 已测试 | AI 后端 4 suites / 9 tests passed |
| AI-T-04 | DeepSeek 联调 | P0 | 待人工验收 | 使用环境变量，本地验证不泄露 Key |
| AI-T-05 | 主聊天页冒烟 | P0 | 待人工验收 | 新对话、发送、流式回复、通用结构化卡片、追问；见 `docs/ai-assistant-smoke-test.md` |
| AI-T-06 | 历史记录冒烟 | P0 | 待人工验收 | 列表、分组、进入、删除；见 `docs/ai-assistant-smoke-test.md` |
| AI-T-07 | 安全围栏冒烟 | P0 | 待人工验收 | 前端命中、后端命中、拨打电话入口；见 `docs/ai-assistant-smoke-test.md` |
| AI-T-08 | 游客态冒烟 | P0 | 待人工验收 | 冷启动可看，交互触发登录；见 `docs/ai-assistant-smoke-test.md` |

---

## 十八、AI 助手模块 · P1 增强

| ID | 任务 | 优先级 | 状态 | 备注 |
|----|------|--------|------|------|
| AI-P1-01 | 工具箱功能落地 | P1 | 待办 | 用药提醒、儿保问题、辅食工具等待细化 |
| AI-P1-02 | 语音输入 | P1 | 待办 | 微信录音 + 语音识别 |
| AI-P1-03 | 图片上传/图像分析 | P1 | 待办 | 仅客观描述 + 强制就医引导 |
| AI-P1-04 | 历史搜索 | P1 | 待办 | 标题/摘要/消息内容搜索 |
| AI-P1-05 | AI 内容人工审核追溯 | P1 | 待办 | 后台/审计日志视具体管理端规划 |
| AI-P1-06 | 知识库/RAG | P1 | 待办 | 权威来源可追溯、可配置 |
| AI-P1-07 | 1 岁以上问题分类 | P1 | 待办 | PRD 9.3 延续服务期 |

---

## 十九、其他 Tab 占位页（低优先级）

| ID | 任务 | 优先级 | 状态 | 备注 |
|----|------|--------|------|------|
| O-01 | `pages/mine` 我的页实现 | P1 | 已测试 | 档案卡、宝宝编辑、字体设置、注销账户、自定义 TabBar；见 `docs/mine-smoke-test.md` |
| O-02 | `pages/ai-assistant` AI 助手实现 | P0 | 待办 | 已拆分至 AI-S/AI-F/AI-H/AI-T |

---

## 变更记录

| 日期 | 变更 |
|------|------|
| 2026-05-20 | 初版：汇总全局拆分验收项 + 早教模块 P0/P1 任务与待确认项 |
| 2026-05-20 | D-01～D-08 产品确认通过；同步备注/E-00c/S-12；游戏库 P0 单选、多选入 P1-03 |
| 2026-05-21 | 完成早教 P0 服务端、前端三 Tab、首页联动；server/client 单测与 weapp 构建通过 |
| 2026-05-21 | 新增 `docs/early-edu-smoke-test.md` 真机冒烟清单（T-04～T-07、X-01～X-03） |
| 2026-05-21 | 新增 AI 助手模块任务看板：确认 DeepSeek P0、工具箱占位、独立历史页、结构化卡片、语音 P1、紧急拨号入口 |
| 2026-05-21 | 完成 AI-G 规范与图码：新增 AI 会话流程图、更新 ER/架构图、补充前后端 README |
| 2026-05-21 | 完成 AI-S 后端模块：会话/消息实体、接口、安全围栏、结构化 Prompt、DeepSeek Provider 与单测 |
| 2026-05-21 | 完成 AI-F 主聊天页：顶部栏、预设问题、消息列表、结构化卡片、紧急卡片、输入栏与前端紧急词单测 |
| 2026-05-22 | AI 回复展示升级为通用 `answerType + sections` 结构，兼容旧五段式历史消息并保留风险/来源约束 |
| 2026-05-22 | 完成「我的」模块 P0/P1 核心链路：宝宝档案编辑、字体大小、注销账户、自定义中间突出 AI TabBar 与冒烟清单 |
| 2026-05-21 | 完成 AI-H 历史记录页：独立路由、今天/昨天/更早分组、会话进入、左滑删除、空/加载态与分组单测 |
| 2026-05-21 | 新增 `docs/ai-assistant-smoke-test.md`，记录主聊天、历史、安全围栏、游客态与 DeepSeek 联调验收清单 |
