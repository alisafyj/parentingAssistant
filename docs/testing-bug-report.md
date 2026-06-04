# 小周育儿测试缺陷记录

> 本文记录 AI 测试过程中发现的问题、原因、修复状态与回归结果。密钥、token、用户隐私数据不写入本文。

## 测试矩阵与当前进度

| 模块/链路 | 当前状态 | 说明 |
|---|---|---|
| 后端单测 / 构建 / 启动 | 已通过 | Jest 26 suites / 88 tests；Nest build；`GET /api` |
| 微信登录 | 已通过 | 微信开发者工具手工登录成功，用户入库 |
| 建档 born 模式 | 已通过 | 手工建档回首页正常；接口建档、列表、档案、周龄通过 |
| 建档 due 模式 | 已通过 | due 建档、due 周龄、due 首页、AI/早教预设通过 |
| due → born 显式转换 | 已通过 | 未来出生日期拒绝；明确填写出生日期可转换 |
| 首页 | 已通过基础冒烟 | born/due dashboard、刷新文案基础接口待扩展 |
| 成长 | 已通过核心写入冒烟 | dashboard、喂养、睡眠、生长记录创建/同日更新、睡眠趋势、里程碑通过 |
| AI 问答 / 安全 | SSE 已通过 / 语音配置待处理 | 普通 DeepSeek 回答、紧急词 `emergency`、SSE 普通/紧急/错误事件通过；语音上游模型配置不可用待处理 |
| 早教 | 已通过核心状态流转 | weekly-plan、games、game detail、my-plan、join、leave、interact、重复操作拒绝均已测 |
| 健康日程 | 已通过完整接口冒烟 | definitions、items、preferences、preview/update、generate、summary、upcoming、自定义项、延期/完成/跳过、due 限制均已测 |
| TOS 媒体上传 | 已通过基础冒烟 | 宝宝头像上传、辅食照片上传/删除并清理对象 |
| 我的 / 宝宝档案 | 已通过基础冒烟 | 档案读取、Owner 编辑、非法日期拒绝通过；成员协作待测 |
| 辅食 / 营养 | 已通过完整接口冒烟 | weekly-plan、foods、自定义食物、试敏记录、补录、吃过、照片上传/删除、低月龄/due 边界均已测 |
| 报告 / 导出 | 已通过核心接口冒烟 | latest/list/detail、空态、404、JSON/CSV 导出任务、轮询、下载、自定义范围校验均已测 |
| 提醒设置 | 已通过核心接口冒烟 | preferences 读取/更新、订阅状态合并、推送 mock 日志、健康日程联动、严格布尔校验均已测 |
| 产前内容 | 已通过核心接口冒烟 | 孕周详情、胎教活动、待产包读写、due/born 边界、待产包严格布尔校验、出生转换日期清理均已测 |
| 游客态 / 未登录态 / 权限错误 | 已通过接口冒烟 | H5 游客态基础通过；401、403、无宝宝空态、参数错误、AI 空会话均已测；小程序游客态页面级待手工补充 |
| 小程序页面自动化 | 风险中 / 清单已补 | DevTools CDP/automator 未稳定；已补 33 个页面级手工验收清单与最终回归清单，当前依赖手工验收 + 接口复核 |

| ID | 优先级 | 模块 | 状态 | 现象 | 原因 | 处理/建议 |
|---|---|---|---|---|---|---|
| BUG-001 | P1 | 后端 AI 测试 | 已修复 | `ai.service.spec.ts` 编译失败：`AiService` 构造参数数量不匹配 | `AiService` 新增/调整依赖后，单测 mock 未同步 | 已补齐 `careService` mock，后端测试通过 |
| BUG-002 | P1 | 后端 Baby 测试 | 已修复 | `baby.service.spec.ts` 编译失败：`BabyService` 构造参数数量不匹配 | `BabyService` 新增 `HealthScheduleService` 依赖后，单测 mock 未同步 | 已补齐 `healthScheduleService` mock，后端测试通过 |
| BUG-003 | P1 | 前端早教周历 | 已修复 | `week-calendar.spec.ts` 依赖系统日期导致失败 | `buildWeekCalendarDays(selectedYmd)` 使用当前系统日期生成周，而非传入选中日期 | 已改为以 `selectedYmd` 所在周生成 7 天，前端测试通过 |
| BUG-004 | P0 | 后端运行时依赖 | 已修复 | `node dist/src/main.js` 报错：`Cannot find module 'multer'` | 代码运行时导入 `multer`，但 `package.json` 只有 `@types/multer`，缺少 runtime dependency | 已添加 `multer` 依赖，后端测试/构建/生产启动通过 |
| BUG-005 | P0 | 早教游戏库 | 已修复 | `GET /api/education/games` 返回空列表，但 `games` 表有 10 条数据 | `listGames` 强制 `code IS NOT NULL`；历史 seed 数据 `code` 全为空 | 已为 seed 补稳定 code，并在启动时回填已有 seed 数据的空 code；接口冒烟返回 `total=10` |
| BUG-006 | P1 | 后端成长记录 | 已修复 | 同一天重复提交成长记录（更新语义）时，`POST /api/growth/baby/:babyId/growth-records` 返回 500 | 更新已有记录时 `Repository.save(create({ id: existed.id, ... }))` 返回对象缺少 `createdAt`，`toGrowthRecordView(record)` 调用 `record.createdAt.toISOString()` 抛 `TypeError` | 已在更新路径保留已有 `createdAt`，补充 `growth.service.spec.ts` 同日更新单测；后端全量测试/构建和接口回归通过 |
| BUG-007 | P1 | 后端提醒设置 | 已修复 | `PATCH /api/reminder/preferences` 传入 `{"vaccineEnabled":"yes"}` 返回 200，并实际开启疫苗提醒 | 全局 `ValidationPipe` 开启 `enableImplicitConversion: true`，`@IsBoolean()` 字段会把非空字符串隐式转换为 `true`，导致非法布尔字符串绕过校验并产生推送日志 | 已对提醒 DTO 布尔字段保留原始入参再校验，补充 `update-reminder-preference.dto.spec.ts`；后端全量测试/构建和接口回归通过 |
| BUG-008 | P1 | 后端产前待产包 | 已修复 | `PATCH /api/prenatal/hospital-bag/:itemCode` 传入 `{"checked":"yes"}` 返回 200，并实际更新待产包勾选状态 | 与 BUG-007 同类：全局隐式转换导致 `@IsBoolean()` 接受非空字符串 | 已对 `PatchHospitalBagDto.checked` 保留原始入参再校验，补充 DTO 单测；接口回归通过 |
| BUG-009 | P1 | 前端出生转换 / 后端宝宝档案 | 已修复 | 产前出生转换页调用 `updateBabyProfile(babyId, { birthDate })` 后，档案 `profileMode=born`，但 `expectedDate` 仍残留 | 前端出生转换只传 `birthDate`，后端更新档案时不会在 due→born 时自动清空 `expectedDate` | 已在后端 due→born 只传 `birthDate` 时自动清空 `expectedDate`，并禁止出生日期和预产期同时存在；补充 BabyService 回归测试，接口回归通过 |
| BUG-010 | P2 | 前端孕期 B 超详情页 | 已修复 | 直达 `pages/growth/prenatal-ultrasound-detail/index` 且缺少 `babyId` / `recordId` 参数时，页面一直显示「加载中…」 | 页面 `load()` 在缺少必要参数时直接 `return`，但没有设置错误态；`record` 始终为空，渲染停留在 loading 分支 | 已增加缺参数错误态与返回入口；前端单测、H5 回归、小程序构建通过 |
| BUG-011 | P1 | 前端 AI 安全 / 游客态 | 已修复 | 游客态在 AI 输入框输入「宝宝抽搐昏迷怎么办」并点击发送，优先弹出「登录后使用 AI 助手」，未展示前端紧急就医提示 | `sendQuestion` 先判断 `isGuest` 并 `return`，导致 `checkEmergencyKeyword(content)` 永远不会在游客态执行；同时游客态输入框 disabled，真实用户无法输入紧急情况 | 已允许游客输入紧急情况，先执行本地紧急词检查，命中后展示 `EmergencyCard`；普通问题仍要求登录；前端单测、H5 回归、小程序构建通过 |

## 环境与风险记录

| ID | 模块 | 说明 | 建议 |
|---|---|---|---|
| RISK-001 | Node 环境 | 本机 Node 为 v23.11.1，项目未声明 `engines` | 后续建议声明推荐 Node 版本，避免 Taro/Nest 兼容问题 |
| RISK-002 | 包管理器 | `client` 与 `server` 均存在多 lockfile 混用；`pnpm` 提示后端旧锁文件不兼容 | 未确认前不要强行统一包管理器；如继续 pnpm，需要接受锁文件升级 |
| RISK-003 | 前端依赖 | `client npm install` 提示多项 audit vulnerabilities | 需单独做依赖安全评估，不建议直接 `npm audit fix --force` |
| RISK-004 | 小程序自动化 | 微信开发者工具可打开项目，但 CDP/automator 自动点击链路未稳定打通 | 暂以 H5 替代冒烟 + 手工小程序冒烟清单补充 |
| RISK-005 | 成长游客态 | H5 成长页显示示例宝宝，但游客标识不如首页/AI/早教/我的明显 | 建议后续做 UX 确认 |
| RISK-006 | AI 语音识别配置 | `POST /api/ai/speech-to-text` 正常 m4a 音频已到达上游，但上游返回 `Model does not exist. Please check it carefully.` | 需要核对 `SPEECH_TO_TEXT_MODEL` 是否为当前供应商支持的模型名；修正配置后回归正常音频识别 |
| RISK-007 | 前端 Sass 构建警告 | `npm run build:weapp` 通过，但输出 Dart Sass legacy JS API 与 `@import` deprecation warning | 不阻塞当前构建；后续升级 Sass/Taro 前建议迁移到 `@use` 或跟随 Taro 官方升级方案 |
| RISK-008 | 小程序 DevTools 自动化 | 微信 DevTools CLI 可 open/auto，但 `22773` 是 IDE HTTP 服务非 CDP；尝试 `--remote-debugging-port` 未开放 CDP，桌面截图未显示模拟器内容 | 当前改用 H5 路由替代冒烟 + 微信开发者工具人工逐页验收 |

## 真实配置冒烟记录（2026-06-04）

> 使用 `server/.env` 真实 DeepSeek / TOS 配置进行验证；本文不记录密钥、token、openid、真实用户标识。

### 验证通过项

| 项目 | 结果 |
|---|---|
| 后端启动 | 通过，`PORT=4318 node dist/src/main.js`，`GET /api` 返回 200 |
| 后端单测 | 通过，23 suites / 81 tests passed |
| 后端构建 | 通过，`pnpm run build` 成功 |
| 微信登录后用户态 | 通过，数据库存在 1 个登录用户；测试前无宝宝档案 |
| 创建测试宝宝 | 通过，`POST /api/baby` 成功 |
| 宝宝列表 | 通过，`GET /api/baby` 成功 |
| 周龄接口 | 通过，`GET /api/baby/:id/week-age` 成功 |
| 首页 dashboard | 通过，`GET /api/home/dashboard` 成功 |
| 成长 dashboard | 通过，`GET /api/growth/dashboard` 成功 |
| AI 预设问题 | 通过，`GET /api/ai/preset-questions` 成功 |
| 早教周计划 | 通过，`GET /api/education/weekly-plan` 成功 |
| 健康日程 | 通过，`GET /api/health-schedule/baby/items` 成功 |
| AI 普通问题 | 通过，`POST /api/ai/sessions/:id/messages` 返回结构化回答 |
| AI 紧急词 | 通过，命中后返回 `flag: "emergency"` |
| TOS 宝宝头像上传 | 通过，`POST /api/baby/:id/avatar` 返回可访问 URL |

### 清理结果

- 已删除本次 AI 测试会话。
- 已删除本次上传到 TOS 的测试头像对象。
- 已删除本次创建的 `test_` 前缀测试宝宝及关联计划 / 健康日程 / 成员关系等数据。
- 清理后数据库检查：`test_babies=0`，当前保留真实登录用户 1 个，宝宝 0 个。

## 微信小程序手工建档复核（2026-06-04）

> 用户在微信开发者工具模拟器内完成真实微信登录后的宝宝建档流程；本文不记录宝宝姓名、用户标识、openid、token。

### 手工结果

- 登录后无宝宝时，可进入建档流程。
- 用户完成建档后成功回到首页。
- 首页显示正常。

### 后端只读复核

| 项目 | 结果 |
|---|---|
| 数据库状态 | 通过，`users=1`、`babies=1`、`baby_members=1`、`test_babies=0` |
| 宝宝列表 | 通过，`GET /api/baby` 成功 |
| 宝宝档案 | 通过，`GET /api/baby/:id` 成功 |
| 周龄接口 | 通过，`GET /api/baby/:id/week-age` 成功 |
| 首页 dashboard | 通过，`GET /api/home/dashboard` 成功 |
| 成长 dashboard | 通过，`GET /api/growth/dashboard` 成功 |
| AI 预设问题 | 通过，`GET /api/ai/preset-questions` 成功 |
| 早教周计划 | 通过，`GET /api/education/weekly-plan` 成功 |
| 健康日程 | 通过，`GET /api/health-schedule/baby/items` 成功 |

## 宝宝档案与 due/born 模式接口复核（2026-06-04）

> 本轮使用 `test_` 前缀临时宝宝验证，完成后已清理；不影响真实宝宝档案。

| 项目 | 结果 |
|---|---|
| born 模式创建 | 通过，`POST /api/baby` 成功 |
| born 档案读取 | 通过，`GET /api/baby/:id` 成功 |
| born 档案编辑 | 通过，`PATCH /api/baby/:id` 成功 |
| 清空出生日期和预产期 | 通过，接口拒绝并返回「请填写出生日期或预产期」 |
| born 创建时误传 expectedDate | 通过，接口拒绝并返回「已出生模式请勿传 expectedDate」 |
| due 创建时误传 birthDate | 通过，接口拒绝并返回「预产期模式请勿传 birthDate」 |
| due 创建时预产期早于当天 | 通过，接口拒绝并返回「预产期不得早于今天」 |
| due 模式创建 | 通过，`POST /api/baby` 成功，档案 `profileMode=due` |
| due 周龄/孕周 | 通过，`GET /api/baby/:id/week-age` 成功 |
| due 首页 | 通过，`GET /api/home/dashboard` 成功 |
| due AI 预设 | 通过，`GET /api/ai/preset-questions` 成功 |
| due 早教周计划 | 通过，`GET /api/education/weekly-plan` 成功 |
| due → born：未来出生日期 | 通过，接口拒绝并返回「出生日期不能晚于今天」 |
| due → born：明确出生日期 | 通过，`PATCH /api/baby/:id` 成功，档案 `profileMode=born` |
| 清理结果 | 通过，测试宝宝与关联健康日程/计划/成员关系均已删除，`test_babies=0` |

## 成长记录接口复核（2026-06-04）

> 本轮使用 `test_` 前缀临时宝宝验证，完成后已清理；不影响真实宝宝档案。

| 项目 | 结果 |
|---|---|
| 成长 dashboard 初始读取 | 通过，`GET /api/growth/dashboard` 成功 |
| 配方奶喂养记录 | 通过，`POST /api/growth/baby/:babyId/feeding-records` 成功 |
| 辅食喂养记录 | 通过，`POST /api/growth/baby/:babyId/feeding-records` 成功 |
| 配方奶缺少奶量 | 通过，接口拒绝并返回「请填写 1–2000 ml 的奶量」 |
| 未来喂养时间 | 通过，接口拒绝并返回「喂养时间不能晚于当前时间」 |
| 睡眠记录 | 通过，`POST /api/growth/baby/:babyId/sleep-records` 成功 |
| 睡眠结束早于开始 | 通过，接口拒绝并返回「醒来时间必须晚于入睡时间」 |
| 生长记录创建 | 通过，`POST /api/growth/baby/:babyId/growth-records` 成功 |
| 同日生长记录更新 | 初测失败，返回 500，记录为 BUG-006；修复后回归通过 |
| 生长记录空指标 | 通过，接口拒绝并返回「至少填写体重、身长、头围中的一项」 |
| 写入后成长 dashboard | 通过，`GET /api/growth/dashboard` 成功 |
| 睡眠规律 | 通过，`GET /api/growth/baby/:babyId/sleep-pattern` 成功 |
| 里程碑树 | 通过，`GET /api/growth/baby/:babyId/milestones/tree` 成功 |
| 里程碑达成 | 通过，`POST /api/growth/baby/:babyId/milestones/:milestoneId/achieve` 成功 |
| 清理结果 | 通过，测试宝宝及关联喂养/睡眠/成长/里程碑/健康日程数据均已删除，`test_babies=0` |

### BUG-006 修复回归

| 项目 | 结果 |
|---|---|
| 单测 | 通过，新增 `growth.service.spec.ts` 覆盖同日生长记录更新 |
| 后端全量测试 | 通过，24 suites / 82 tests passed |
| 后端构建 | 通过，`pnpm run build` 成功 |
| 接口回归 | 通过，同日更新返回 201/业务 code 200，且数据库仍仅保留 1 条当天生长记录 |
| 清理结果 | 通过，BUG-006 回归用 `test_` 宝宝及关联数据已删除，`test_babies=0` |

## 早教计划交互链路复核（2026-06-04）

> 本轮使用 `test_` 前缀临时 born/due 宝宝验证，完成后已清理；不影响真实宝宝档案。

| 项目 | 结果 |
|---|---|
| 游客游戏库 | 通过，未登录 `GET /api/education/games` 成功 |
| 登录游戏库 | 通过，登录态 `GET /api/education/games` 成功 |
| 游戏详情 | 通过，游客 `GET /api/education/games/:id` 成功 |
| born weekly-plan | 通过，生成 7 条本周计划 |
| my-plan 初始读取 | 通过，`GET /api/education/my-plan` 成功 |
| join 计划 | 通过，`POST /api/education/plans/:id/join` 成功，状态为 `joined` |
| 重复 join | 通过，接口拒绝并返回「该计划已加入或不可重复加入」 |
| join 后 my-plan | 通过，`GET /api/education/my-plan` 成功 |
| leave 已加入计划 | 通过，`POST /api/education/plans/:id/leave` 成功，状态回到 `planned` |
| 重复 leave | 通过，接口拒绝并返回「该计划未加入或不可取消」 |
| interact planned 计划 | 通过，`POST /api/education/plans/:id/interact` 成功，状态为 `interacted`，写入 1 条 `game_logs` |
| 重复 interact | 通过，接口拒绝并返回「该计划已完成或不可记录」 |
| interacted 后 leave | 通过，接口拒绝并返回「该计划未加入或不可取消」 |
| interact 后 my-plan | 通过，`GET /api/education/my-plan` 成功 |
| interact 后首页联动 | 通过，`GET /api/home/dashboard` 成功 |
| due weekly-plan | 通过，预产期模式 `GET /api/education/weekly-plan` 成功 |
| 清理结果 | 通过，测试 born/due 宝宝及关联 plans/game_logs/健康日程/成员关系均已删除，`test_babies=0` |

## 健康日程完整链路复核（2026-06-04）

> 本轮使用 `test_` 前缀临时 born/due 宝宝验证，完成后已清理；不影响真实宝宝档案。

| 项目 | 结果 |
|---|---|
| definitions 全量 | 通过，`GET /api/health-schedule/definitions` 成功，当前 48 条定义 |
| definitions 类型筛选 | 通过，`scheduleType=vaccine` 成功 |
| born 宝宝自动日程 | 通过，创建 born 宝宝后生成健康日程 |
| definitions forBabyId | 通过，可返回宝宝计划内标记 |
| items 列表 | 通过，`GET /api/health-schedule/baby/items` 成功 |
| pending items 筛选 | 通过，`status=pending` 成功 |
| preferences 读取 | 通过，`GET /api/health-schedule/baby/:babyId/preferences` 成功 |
| preferences preview | 通过，`POST /preferences/preview` 成功 |
| preferences update | 通过，`PATCH /preferences` 成功，产生偏好记录 |
| generate | 通过，`POST /generate` 成功 |
| summary | 通过，`GET /api/health-schedule/baby/summary` 成功 |
| upcoming | 通过，`GET /api/health-schedule/baby/upcoming` 成功 |
| 自定义 pending 项 | 通过，`POST /api/health-schedule/baby/:babyId/items` 成功 |
| completed 缺 actualDate | 通过，接口拒绝 |
| 重复标准定义项 | 通过，接口拒绝并返回「该针次已在计划中，请勿重复添加」 |
| 延期 item | 通过，仅传 `plannedDate` 后状态进入延期语义 |
| 完成 item | 通过，`status=completed` + `actualDate` 成功 |
| 跳过 item | 通过，当前 pending 项 `status=skipped` 成功 |
| completed/skipped 筛选 | 通过，列表筛选成功 |
| due preferences 读取 | 通过，预产期宝宝可读取默认偏好 |
| due preferences update | 通过，接口拒绝并返回「宝宝尚未登记出生日期」 |
| due create item | 通过，接口拒绝并返回「宝宝尚未登记出生日期」 |
| due generate | 通过，返回业务 `ok=false` /「宝宝尚未登记出生日期」 |
| 清理结果 | 通过，测试 born/due 宝宝及关联健康日程/偏好/成员关系均已删除，`test_babies=0` |

### 备注

- 偏好更新 / 重新生成后，旧日程项可能被跳过或替换；本轮使用偏好更新后的当前 pending 项复测了跳过操作，结果通过。

## 辅食 / 营养完整链路复核（2026-06-04）

> 本轮使用 `test_` 前缀临时宝宝验证，完成后已清理；不影响真实宝宝档案。

| 项目 | 结果 |
|---|---|
| 6 月龄 born 宝宝 weekly-plan | 通过，`GET /api/nutrition/solid-food/weekly-plan` 成功，生成 7 条计划 |
| 食物库 babyId 筛选 | 通过，`GET /api/nutrition/solid-food/foods` 成功 |
| 食物库分类筛选 | 通过，`category=grain` 成功 |
| 食物库 keyword 搜索 | 通过，`keyword` 成功 |
| 自定义食物创建 | 通过，`POST /api/nutrition/solid-food/foods/custom` 成功 |
| 自定义食物重复提交 | 通过，按名称去重返回已有食物 |
| tried-foods 初始读取 | 通过，`GET /tried-foods` 成功 |
| trial-records 初始读取 | 通过，`GET /trial-records` 成功 |
| 计划照片上传 | 通过，`POST /plans/:id/photo` 成功并返回 TOS URL |
| 计划吃过打卡 | 通过，`POST /plans/:id/eat` 成功，状态为 `eaten`，同步写入 feeding_records |
| 计划照片删除 | 通过，`DELETE /plans/:id/photo` 成功 |
| 吃过后 weekly-plan | 通过，计划进度可读取 |
| 吃过后 tried-foods | 通过，已尝试食物可读取 |
| trial-records all/safe | 通过，列表筛选成功 |
| trial detail | 通过，按 `foodItemId` 查询排敏详情成功 |
| 补录异常反应 | 通过，`POST /trial-records/log` 成功，`showMedicalTip=true` |
| 补录未来时间 | 通过，接口拒绝并返回「补录时间不能晚于当前时间」 |
| 补录超过 30 天 | 通过，接口拒绝并返回「仅支持补录最近 30 天内的记录」 |
| trial-records abnormal | 通过，异常筛选成功 |
| 成长 dashboard 联动 | 通过，辅食打卡后 `GET /api/growth/dashboard` 成功 |
| 低月龄 born 宝宝 | 通过，未满 4 个月访问 weekly-plan 被拒绝 |
| due 宝宝 weekly-plan | 通过，返回预产期模式占位视图 |
| due 宝宝自定义食物 | 通过，接口拒绝并返回「预产期模式暂不支持辅食计划」 |
| TOS 清理 | 通过，已删除本轮上传的测试辅食照片对象 |
| 数据清理 | 通过，测试宝宝、meal_plans、feeding_records、自定义食物均已清理，`test_babies=0`、`test_foods=0` |

## 报告 / 导出核心链路复核（2026-06-04）

> 本轮使用 `test_` 前缀临时 born/due 宝宝验证，完成后已清理；不影响真实宝宝档案。

| 项目 | 结果 |
|---|---|
| 不存在宝宝 report latest | 通过，返回 404「宝宝不存在」 |
| born 宝宝 report latest 空态 | 通过，返回成功且数据为空 |
| born 宝宝 report list 空态 | 通过，返回成功且列表为空 |
| 构造喂养/睡眠/成长基础数据 | 通过，相关接口写入成功 |
| 构造测试周报记录 | 通过，写入 1 条 ready weekly report |
| report latest seeded | 通过，`GET /api/report/baby/:babyId/weekly/latest` 成功 |
| report list seeded | 通过，`GET /api/report/baby/:babyId/reports` 成功 |
| report detail seeded | 通过，`GET /api/report/baby/:babyId/reports/:reportId` 成功 |
| report detail 随机 ID | 通过，返回 404「报告不存在」 |
| export custom 缺日期 | 通过，接口拒绝 |
| export custom 起止反转 | 通过，接口拒绝并返回「开始日期不能晚于结束日期」 |
| export JSON job | 通过，创建、轮询至 ready、下载成功 |
| export CSV job | 通过，创建、轮询至 ready、下载成功 |
| due report latest 空态 | 通过，返回成功且数据为空 |
| due report list 空态 | 通过，返回成功且列表为空 |
| 导出文件清理 | 通过，已删除本轮生成的 JSON/CSV 文件 |
| 数据清理 | 通过，测试宝宝、report_records、export_jobs、喂养/睡眠/成长/健康日程数据均已清理，`test_babies=0` |

### 备注

- 本轮最初用 shell 拼接 SQL 构造测试周报时，`$$` 被 shell 展开导致插入失败；这是测试脚本问题，不是业务 bug。已改用安全的参数化执行方式继续测试，业务接口未产生错误日志。

## 提醒设置链路复核（2026-06-04）

> 本轮使用 `test_` 前缀临时 born 宝宝验证，完成后已清理；不影响真实宝宝档案。

| 项目 | 结果 |
|---|---|
| preferences 缺 babyId | 通过，接口拒绝并返回 `babyId must be a UUID` |
| preferences 不存在宝宝 | 通过，接口拒绝并返回「宝宝不存在」 |
| 健康日程 upcoming baseline | 通过，`GET /api/health-schedule/baby/upcoming` 成功 |
| preferences 初始读取 | 通过，默认 `vaccine/checkup/dailySummary=false`、`advanceDays=0` |
| advanceDays 非 0/1 | 通过，接口拒绝 |
| 布尔字段传字符串 | 初测失败，`vaccineEnabled: "yes"` 被接受并开启提醒，记录为 BUG-007；修复后回归通过 |
| 开启全部提醒 | 通过，`vaccine/checkup/dailySummary=true`、`advanceDays=1`、订阅状态写入成功 |
| 开启后读取 | 通过，状态保持正确 |
| 推送日志写入 | 通过，开启 3 类提醒后写入 3 条 mock 日志，模板未配置时状态为 `MOCK_SENT` |
| subscriptionState 合并 | 通过，新增字段后保留既有订阅状态 |
| 关闭全部提醒 | 通过，三个开关均可关闭 |
| 重新开启 vaccine | 通过，只新增 1 条疫苗提醒 mock 日志 |
| 最终读取 | 通过，preferences 可读取 |
| 健康日程联动 | 通过，开启提醒前后 upcoming 查询成功，测试宝宝健康日程 42 条 |
| 清理结果 | 通过，测试宝宝、reminder_preferences、reminder_push_logs、健康日程数据均已删除，`test_babies=0` |

### 备注

- 本轮 SQL 统计脚本曾误用列名 `reminder_type`，实际 TypeORM 生成列名为 `reminderType`；这是测试脚本问题，不是业务 bug。已改用不依赖该列排序的统计方式继续测试。

### BUG-007 修复回归

| 项目 | 结果 |
|---|---|
| 单测 | 通过，新增 DTO 单测覆盖真正 boolean 与字符串/数字非法输入 |
| 后端全量测试 | 通过，25 suites / 84 tests passed |
| 后端构建 | 通过，`pnpm run build` 成功 |
| 接口回归：`"yes"` | 通过，`vaccineEnabled: "yes"` 返回 400 |
| 接口回归：`"false"` | 通过，`vaccineEnabled: "false"` 返回 400 |
| 接口回归：`"true"` | 通过，`checkupEnabled: "true"` 返回 400 |
| 接口回归：合法 boolean | 通过，真正的 boolean 入参可正常更新提醒设置并写入 mock push log |
| 清理结果 | 通过，BUG-007 回归用 `test_` 宝宝及提醒/健康日程关联数据已删除，`test_babies=0` |

## 产前内容与出生转换链路复核（2026-06-04）

> 本轮使用 `test_` 前缀临时 due/born 宝宝验证，完成后已清理；不影响真实宝宝档案。

| 项目 | 结果 |
|---|---|
| due 宝宝创建 | 通过，`POST /api/baby` 预产期模式成功 |
| 孕 28 周详情 | 通过，`GET /api/prenatal/weeks/28` 成功，包含胎教/待产包/AI 行动入口 |
| 孕 40 周详情 | 通过，`GET /api/prenatal/weeks/40` 成功 |
| 胎教活动详情 | 通过，`GET /api/prenatal/edu-activities/prenatal_edu_w28_music` 成功 |
| 不存在胎教活动 | 通过，返回 404「胎教活动不存在」 |
| 待产包初始读取 | 通过，`GET /api/prenatal/hospital-bag` 成功，当前 36 项 |
| 待产包勾选 | 通过，`PATCH /api/prenatal/hospital-bag/:itemCode` checked=true 成功 |
| 勾选后待产包读取 | 通过，summary 更新可读取 |
| 待产包取消勾选 | 通过，checked=false 成功 |
| 不存在待产包项 | 通过，返回 404「待产包清单项不存在」 |
| 待产包 checked 字符串 | 初测失败，`checked:"yes"` 被接受，记录为 BUG-008；修复后回归通过 |
| due 首页 dashboard | 通过，`GET /api/home/dashboard` 成功 |
| born 宝宝访问孕周详情 | 通过，接口拒绝并返回「当前宝宝不是预产期模式」 |
| born 宝宝访问待产包 | 通过，接口拒绝并返回「当前宝宝不是预产期模式」 |
| 出生转换页同款 payload | 初测失败，`PATCH /api/baby/:id` 只传 `birthDate` 后 `expectedDate` 仍残留，记录为 BUG-009；修复后回归通过 |
| 转 born 后访问孕周详情 | 通过，接口拒绝并返回「当前宝宝不是预产期模式」 |
| 清理结果 | 通过，测试 due/born 宝宝、待产包记录、健康日程及成员关系均已删除，`test_babies=0` |

### BUG-008 / BUG-009 修复回归

| 项目 | 结果 |
|---|---|
| 单测 | 通过，新增 `patch-hospital-bag.dto.spec.ts`，扩展 `baby.service.spec.ts` |
| 后端全量测试 | 通过，26 suites / 88 tests passed |
| 后端构建 | 通过，`pnpm run build` 成功 |
| BUG-008 接口回归：`checked:"yes"` | 通过，返回 400 |
| BUG-008 接口回归：`checked:"false"` | 通过，返回 400 |
| BUG-008 接口回归：合法 boolean | 通过，`checked:true` 正常更新 |
| BUG-009 接口回归：出生转换页 payload | 通过，只传 `birthDate` 后 `expectedDate=null` |
| 清理结果 | 通过，BUG-008/009 回归用 `test_` 宝宝及待产包/健康日程关联数据已删除，`test_babies=0` |

## AI SSE 与语音转文字复核（2026-06-04）

> 本轮使用 `test_` 前缀临时 born 宝宝验证，完成后已清理；不影响真实宝宝档案。

| 项目 | 结果 |
|---|---|
| AI 会话创建 | 通过，`POST /api/ai/sessions` 成功 |
| SSE 普通问题 | 通过，返回 `meta`、多段 `delta`、`done` 事件 |
| SSE 紧急词 | 通过，返回 `meta`、`emergency` 事件，不展示模型生成内容 |
| SSE 不存在会话 | 通过，返回 `error` 事件 |
| speech-to-text 无文件 | 通过，返回 400「请上传语音文件」 |
| speech-to-text 非音频文件 | 通过，返回 400「不支持的语音格式」 |
| speech-to-text 正常 m4a 音频 | 未通过，后端成功转发上游，但上游返回 400：`Model does not exist. Please check it carefully.`，对外返回 503 |
| 清理结果 | 通过，测试宝宝、AI 会话、AI 消息、健康日程关联数据均已删除，`test_babies=0` |

### 备注

- SSE 链路本身已通过。
- 语音识别失败点不在上传/鉴权/文件类型校验，而是上游模型配置不可用，记录为 RISK-006。

## 未登录 / 权限 / 空态 / 错误态复核（2026-06-04）

> 本轮创建 `test_` 前缀临时用户与临时 born 宝宝验证，完成后已清理；不影响真实用户与真实宝宝档案。

| 项目 | 结果 |
|---|---|
| 无 token 访问宝宝列表 | 通过，`GET /api/baby` 返回 401「未登录或登录已过期」 |
| 非法 token 访问宝宝列表 | 通过，`GET /api/baby` 返回 401「未登录或登录已过期」 |
| 新用户无宝宝列表 | 通过，`GET /api/baby` 返回 200，列表为空 |
| 新用户无宝宝首页 | 通过，`GET /api/home/dashboard` 返回 404「请先创建宝宝档案」 |
| 新用户 AI 会话空态 | 通过，`GET /api/ai/sessions` 返回分页结构，`items=[]` |
| 新用户早教 my-plan | 通过，`GET /api/education/my-plan` 返回 404「请先创建宝宝档案」 |
| 跨用户读取宝宝档案 | 通过，`GET /api/baby/:id` 返回 403「无权查看该宝宝档案」 |
| 跨用户编辑宝宝档案 | 通过，`PATCH /api/baby/:id` 返回 403「仅宝宝档案拥有者可编辑」 |
| 跨用户成长 dashboard | 通过，`GET /api/growth/dashboard?babyId=...` 返回 403 |
| 跨用户报告 latest | 通过，`GET /api/report/baby/:babyId/weekly/latest` 返回 403 |
| 跨用户健康日程偏好 | 通过，`GET /api/health-schedule/baby/:babyId/preferences` 返回 403 |
| 跨用户导出任务 | 通过，合法 DTO 下 `POST /api/export/baby/:babyId/jobs` 返回 403 |
| 提醒设置非法布尔 | 通过，`PATCH /api/reminder/preferences?babyId=...` 传 `dailySummaryEnabled:"yes"` 返回 400 |
| 报告 latest 空态 | 通过，`GET /api/report/baby/:babyId/weekly/latest` 返回 200 空数据 |
| 清理结果 | 通过，临时宝宝、临时用户、AI/健康日程/成员关系等关联数据均已删除，`test_babies=0`、`test_users=0`，真实 `users=1`、`babies=1` |

### 备注

- 本轮有两处测试脚本预期/参数位置修正：`GET /api/ai/sessions` 返回分页对象不是数组；提醒接口 `babyId` 位于 query 而不是 body。修正后复核通过，不记为业务 bug。

## 小程序页面级清单与前端构建复核（2026-06-04）

| 项目 | 结果 |
|---|---|
| 页面路由梳理 | 通过，`client/src/app.config.ts` 共 33 个页面，无分包 |
| 页面级手工验收清单 | 已新增 `docs/weapp-page-acceptance-checklist.md`，覆盖登录态、无宝宝、born、due、空态、错误态 |
| 最终总回归清单 | 已新增 `docs/final-regression-checklist.md`，覆盖环境构建、主链路、数据写入、安全权限、空态错误态、剩余风险、发布前清理 |
| 前端单测 | 通过，22 files / 69 tests passed |
| 小程序构建 | 通过，`TARO_APP_API=http://127.0.0.1:4318/api npm run build:weapp` 成功 |

### 备注

- 小程序构建有 Sass deprecation warning，不阻塞构建，已记录为 RISK-007。
- 页面级自动点击仍未打通；新增清单用于微信开发者工具人工逐页验收，避免漏测 33 个页面。

## 小程序页面自动化尝试与 H5 替代冒烟（2026-06-04）

| 项目 | 结果 |
|---|---|
| 微信开发者工具 CLI open | 通过，`cli open --project client --port 22773` 成功 |
| 微信开发者工具 CLI auto | 通过，`cli auto --trust-project` 成功 |
| agent-browser 连接 `22773` | 未通过，`22773` 是 IDE HTTP 服务端口，不是 CDP 端口 |
| `--remote-debugging-port=9229` | 未通过，微信开发者工具未暴露可连接 CDP |
| 桌面截图观察 | 未通过，截图只显示微信开发者工具菜单/空白区域，未显示小程序模拟器内容 |
| H5 构建 | 通过，`TARO_APP_API=http://127.0.0.1:4318/api npm run build:h5` 成功 |
| H5 33 页面路由冒烟 | 32/33 非白屏；1 个详情页无参数直达卡在「加载中…」，记录为 BUG-010 |
| 临时 H5 服务 | 已停止，端口 4321 临时服务已关闭 |

### H5 路由冒烟结论

- 欢迎页、法律页、建档、首页、成长、辅食、里程碑、睡眠规律、AI、早教、我的、健康日程、报告、导出、设置/皮肤/帮助等页面均可渲染非空内容。
- `pages/growth/prenatal-ultrasound-detail/index` 缺少参数时只显示「加载中…」，没有错误态或返回入口，记录为 BUG-010。
- 部分详情页无参数直达会显示「缺少活动编号」「专题不存在」等错误态，属于可接受错误态；微信端仍需按真实导航入口手工复核。

### BUG-010 修复回归

| 项目 | 结果 |
|---|---|
| 修复内容 | 通过，B 超详情页缺少 `babyId` / `recordId` 时显示「缺少 B 超记录参数，请返回后重试」与返回入口 |
| 前端单测 | 通过，22 files / 69 tests passed |
| H5 构建 | 通过，`TARO_APP_API=http://127.0.0.1:4318/api npm run build:h5` 成功 |
| H5 路由回归 | 通过，直达 `#/pages/growth/prenatal-ultrasound-detail/index` 不再卡在「加载中…」 |
| 小程序构建 | 通过，`TARO_APP_API=http://127.0.0.1:4318/api npm run build:weapp` 成功 |
| 清理结果 | 通过，临时 H5 4321 服务已停止 |

## H5 页面交互替代验收：欢迎 / 游客 / 建档入口（2026-06-04）

> 微信开发者工具自动点击链路仍不可用，本轮使用 Taro H5 构建作为页面交互替代冒烟；微信端仍需按 `docs/weapp-page-acceptance-checklist.md` 人工复核。

| 项目 | 结果 |
|---|---|
| H5 构建 | 通过，`TARO_APP_API=http://127.0.0.1:4318/api npm run build:h5` 成功 |
| 欢迎页可见 | 通过，显示微信一键登录、暂不登录、隐私政策、用户协议 |
| 隐私政策入口 | 通过，点击后页面栈中展示隐私政策正文；H5 URL 仍停留 welcome 属 Taro 栈表现 |
| 用户协议入口 | 通过，点击后页面栈中展示用户协议正文；H5 URL 仍停留 welcome 属 Taro 栈表现 |
| 游客入口 | 通过，点击「暂不登录」进入首页游客态 |
| 游客首页 | 通过，显示未登录提示、示例周龄内容、登录引导和免责声明 |
| 游客成长页 | 通过，显示示例宝宝成长工作台和登录引导 |
| 游客 AI 页 | 通过，显示 AI 助手、免责声明、预设问题和语音入口 |
| 游客早教页 | 通过，显示游客模式、游戏库/计划内容和登录引导 |
| 游客我的页 | 通过，显示登录引导、帮助与协议/免责声明入口 |
| 建档入口页 | 通过，显示「进入出生后建档」和「进入孕期建档」 |
| 出生后建档表单 | 通过，点击进入出生后建档 Step 1，显示宝宝小名、日期、性别、下一步 |
| 建档必填错误态 | 通过，未填写小名点击下一步，提示「请先填写宝宝小名」 |
| 清理结果 | 通过，临时 H5 4321 服务已停止 |

### 备注

- H5 下部分 Taro 页面栈跳转会出现正文已渲染但 URL 未变化，按页面文本判定。
- 本轮未创建真实/测试宝宝，不涉及数据库清理。

## H5 页面交互替代验收：建档表单 / 出生转换入口（2026-06-04）

> 本轮继续使用 H5 替代交互验证建档页内部状态流转；未登录提交会被登录态保护拦截，不创建宝宝。

| 项目 | 结果 |
|---|---|
| H5 验收环境 | 通过，临时 4321 服务启动成功 |
| 建档模式选择页 | 通过，显示「进入出生后建档」与「进入孕期建档」 |
| due 建档入口 | 通过，点击进入孕期建档 Step1，显示「宝宝小名（选填）」「预产期」「开始孕期陪伴」 |
| due 未登录提交保护 | 通过，游客态点击「开始孕期陪伴」后回到登录/欢迎保护链路，未创建宝宝 |
| born 建档 Step1 | 通过，点击进入出生后建档 Step1，显示宝宝小名、生日、性别、下一步 |
| born 小名输入 | 通过，H5 输入 `test_h5_born` 后可继续 |
| born Step1 → Step2 | 通过，点击「下一步」进入喂养方式/过敏史可选信息页 |
| born Step2 → Step1 | 通过，点击「上一步」返回 Step1 |
| due→born 出生转换入口 | 通过，直达出生转换页显示确认状态与「已出生，填写生日」 |
| due→born 日期步骤 | 通过，点击「已出生，填写生日」进入出生日期步骤 |
| 清理结果 | 通过，临时 H5 4321 服务已停止；数据库 `test_babies=0`，真实 `users=1`、`babies=1` |

### 备注

- 本轮只验证页面交互状态流转，不提交真实 born/due 宝宝；完整接口建档和 due→born 已在后端/API 链路中通过。
- 微信小程序端仍需人工按页面清单点击确认视觉与原生授权表现。

## H5 页面交互替代验收：健康日程 / 我的页面组（2026-06-04）

> 本轮使用 H5 替代交互验证健康日程与我的页相关二级页面；未创建宝宝/用户。

| 项目 | 结果 |
|---|---|
| H5 验收环境 | 通过，临时 4321 服务启动成功 |
| 健康日程列表无宝宝态 | 通过，显示「请先创建宝宝档案，系统会根据出生日期生成计划」 |
| 健康日程设置无宝宝态 | 通过，显示「管理接种计划」「请先创建宝宝档案」 |
| 健康日程新增页 | 通过，显示类型、选择条目、计划日期、完成标记、免责声明、保存按钮 |
| 报告详情空态 | 通过，显示「成长周报」「暂无报告数据」 |
| 导出页 | 通过，显示时间范围、文件格式、开始导出和导出说明 |
| 设置页 | 通过，显示提醒管理、皮肤与模式、协议/隐私/免责声明、清除本地缓存 |
| 设置 → 皮肤 | 通过，从设置页点击「皮肤与模式」可进入皮肤页 |
| 皮肤页 | 通过，显示字体大小小/标准/大与浅色模式说明 |
| 皮肤页字体交互 | 通过，点击「大」后页面显示「字体已更新」 |
| 帮助页 | 通过，显示常见问题、问题反馈、提交反馈、联系邮箱 |
| 导出游客/无宝宝保护 | 通过，游客态点击开始导出后页面保持稳定，不白屏 |
| 健康日程新增保存保护 | 通过，游客/无宝宝态点击保存后页面保持稳定，不白屏 |
| 清理结果 | 通过，临时 H5 4321 服务已停止；数据库 `test_babies=0`，真实 `users=1`、`babies=1` |

### 备注

- 设置页到帮助页点击在 H5 下未发生路由变化，但帮助页直达渲染正常；微信端需人工复核设置页「帮助与反馈」入口。
- 导出/新增页本轮只验证游客/无宝宝状态下页面稳定性；完整接口写入和权限已在 API 冒烟中覆盖。

## H5 页面交互替代验收：成长二级页 / 早教 / AI（2026-06-04）

| 项目 | 结果 |
|---|---|
| H5 验收环境 | 通过，临时 4321 服务启动成功 |
| 睡眠规律页 | 通过，显示本周概览、推荐区间、每日总睡眠、规律解读 |
| 里程碑页 | 通过，显示技能树、技能总览、已点亮/本阶段/未来锁定技能 |
| 里程碑记录交互 | 通过，点击可记录节点后弹出记录面板，页面稳定 |
| 辅食页 | 通过，显示本周辅食计划、标记已吃、宝宝反应、食物库、AI 建议 |
| 辅食游客点击保护 | 通过，点击「标记已吃」弹出登录后解锁提示，页面稳定 |
| 照护专题列表 | 通过，显示专题分类、推荐专题、阅读要点 |
| 照护专题详情缺参数 | 通过，显示「专题不存在」错误态 |
| B 超编辑页 | 通过，显示基本信息、测量项、免责声明、保存并计算百分位 |
| B 超详情缺参数 | 通过，显示 BUG-010 修复后的错误态和返回入口 |
| B 超趋势页 | 通过，显示体重趋势和「不能替代医院报告」提示 |
| 早教初始页 | 通过，显示本周计划、游戏库、我的计划、游客登录引导 |
| 早教游戏库 Tab | 通过，点击后页面稳定，游戏列表可见 |
| 早教我的计划 Tab | 通过，点击后显示登录后查看我的计划提示 |
| AI 助手初始页 | 通过，显示 AI 助手、免责声明、预设问题、语音/发送入口 |
| AI 游客普通发送保护 | 通过，游客态点击发送弹出「登录后使用 AI 助手」 |
| AI 历史游客保护 | 通过，游客态直达历史页回到欢迎/登录链路 |
| AI 游客紧急词前端提示 | 未通过，输入「宝宝抽搐昏迷怎么办」后优先显示登录弹窗，未展示紧急就医提示，记录为 BUG-011 |
| 清理结果 | 通过，临时 H5 4321 服务已停止；数据库 `test_babies=0`，真实 `users=1`、`babies=1` |

### 备注

- 成长、早教页面本轮未发现新阻断问题。
- AI 紧急词后端兜底此前已通过；本轮发现的是前端游客态预检顺序问题。

### BUG-011 修复回归

| 项目 | 结果 |
|---|---|
| 修复内容 | 通过，游客态 AI 输入框不再禁用，placeholder 改为「紧急情况可直接输入，普通问题登录后提问」 |
| 紧急词处理顺序 | 通过，`sendQuestion` 先读取内容并执行本地紧急词检查；非紧急游客问题仍要求登录 |
| 发送按钮冒泡 | 通过，发送按钮阻止冒泡，避免紧急卡和登录弹窗同时出现 |
| 前端单测 | 通过，22 files / 69 tests passed |
| H5 构建 | 通过，`TARO_APP_API=http://127.0.0.1:4318/api npm run build:h5` 成功 |
| H5 游客紧急词回归 | 通过，输入「宝宝抽搐昏迷怎么办」后显示「请立即就医」「拨打 120」，且不再弹出「登录后使用 AI 助手」 |
| 小程序构建 | 通过，`TARO_APP_API=http://127.0.0.1:4318/api npm run build:weapp` 成功 |
| 清理结果 | 通过，临时 H5 4321 服务已停止 |

## 最终总回归（2026-06-04）

| 项目 | 结果 |
|---|---|
| 后端全量测试 | 通过，26 suites / 88 tests passed |
| 后端构建 | 通过，`pnpm run build` 成功 |
| 前端全量测试 | 通过，22 files / 69 tests passed |
| 小程序构建 | 通过，`TARO_APP_API=http://127.0.0.1:4318/api npm run build:weapp` 成功 |
| 数据库测试宝宝清理 | 通过，`test_babies=0` |
| 数据库测试用户清理 | 通过，`test_users=0` |
| 真实数据保留 | 通过，真实 `users=1`、`babies=1` |
| 测试 AI 会话清理 | 通过，测试宝宝关联 AI 会话为 0 |

### 最终剩余风险

| 风险 | 当前状态 | 建议 |
|---|---|---|
| AI 语音识别正常音频 | 正常 m4a 音频到达上游，但上游返回 `Model does not exist` | 核对并修正 `SPEECH_TO_TEXT_MODEL` 后回归正常语音识别 |
| 微信小程序自动点击 | CLI open/auto 可用，但 CDP/automator 未稳定；H5 替代冒烟已覆盖大量页面 | 发布前按 `docs/weapp-page-acceptance-checklist.md` 在微信开发者工具人工逐页点击 |
| Sass deprecation warning | 前端/小程序构建通过，但仍有 Dart Sass legacy JS API 与 `@import` warning | 不阻塞发布；后续依赖升级时迁移 Sass 写法 |
| server lockfile | `server/package.json` 新增 runtime dependency `multer`；`pnpm-lock.yaml` 按用户选择还原，未同步 | 发布/CI 安装前确认包管理器策略并同步对应 lockfile |
| Node/packageManager | 项目未声明 `engines` / `packageManager` | 发布前建议指定推荐 Node 与包管理器版本 |

### 最终结论

- BUG-001 至 BUG-011 均已修复并完成对应回归。
- 后端、前端、小程序构建与自动化测试均通过。
- 数据库测试数据已清理，真实用户/宝宝数据保持存在。
- 当前主要阻塞不是代码回归失败，而是语音识别上游模型配置与微信端人工验收。
