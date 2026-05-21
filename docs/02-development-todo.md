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

## 十二、其他 Tab 占位页（低优先级）

| ID | 任务 | 优先级 | 状态 | 备注 |
|----|------|--------|------|------|
| O-01 | `pages/mine` 我的页实现 | P1 | 待办 | 当前占位 |
| O-02 | `pages/ai-assistant` AI 助手实现 | P1 | 待办 | 当前占位 |

---

## 变更记录

| 日期 | 变更 |
|------|------|
| 2026-05-20 | 初版：汇总全局拆分验收项 + 早教模块 P0/P1 任务与待确认项 |
| 2026-05-20 | D-01～D-08 产品确认通过；同步备注/E-00c/S-12；游戏库 P0 单选、多选入 P1-03 |
| 2026-05-21 | 完成早教 P0 服务端、前端三 Tab、首页联动；server/client 单测与 weapp 构建通过 |
| 2026-05-21 | 新增 `docs/early-edu-smoke-test.md` 真机冒烟清单（T-04～T-07、X-01～X-03） |
