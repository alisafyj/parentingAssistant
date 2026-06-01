# 已出生宝宝全流程体验设计（V1）

> 对照 PRD V2.2、`mermaid/预产期模式全链路体验蓝图.mermaid` 与当前实现梳理。  
> 目标：从预产期切换为出生后，全端状态一致、Tab 文案正确、各模块按周龄展示出生后内容。

---

## 1. 模式判定真源（Single Source of Truth）

| 优先级 | 条件 | 模式 |
|--------|------|------|
| 1 | `birthDate` 有值 | **已出生 `born`** |
| 2 | 无 `birthDate` 且有 `expectedDate` | **预产期 `due`** |
| 3 | 其余 | 按接口 `profileMode`，默认 `born` |

**原则**：只要有出生日期，前端一律按已出生处理，**不得**仅因 `profileMode` 缓存仍为 `due` 而展示待产 UI。

**切换触发**：`pages/prenatal/birth-transition` 保存 `birthDate` → 更新 Context → `emitBabyProfileChanged` → 各 Tab `useDidShow` 刷新 + 自定义 TabBar 更新文案。

---

## 2. 用户旅程（Happy Path）

### 2.1 登录 / 欢迎

- 游客：仅浏览首页/早教示例，无档案。
- 登录：微信授权 → 有档案进首页，无档案进创建页。

### 2.2 创建档案（已出生）

- 选择「宝宝已出生」→ 姓名、性别、**出生日期**、喂养方式等。
- 写入后 `currentBaby.profileMode = born`，`birthDate` 入库。
- 进入首页：**出生后首页**（周龄导航 + 今日行动 + 心语等）。

### 2.3 创建档案（预产期）→ 转出生

- 选择「还在孕期」→ 预产期、默认名「待产宝宝」等。
- 使用 **预产期首页 / 陪伴 Tab / 孕期成长**。
- 我的页提供「宝宝出生了？登记生日」→ 转出生向导。
- 登记成功后：**应**自动变为出生后模式（本次修复重点）。

### 2.4 首页（已出生）

- 顶栏：`{宝宝名} · 第 X 周 · 第 Y 天` + `出生第 N 天`。
- 周龄条：0–52 周，未来周虚线锁定（当前周 +4）。
- 卡片：今日行动、发育里程碑、心语、喂养/睡眠快捷入口等（按周龄接口）。
- **不应**再出现待产包主入口、孕周主导航。

### 2.5 成长 Tab（已出生）

- 顶栏同首页逻辑（`profileMode=born`）。
- Tab：**喂养 / 睡眠 / 生长 / 发育**（非「新生儿照护」孕期 Tab）。
- 记录写入、曲线、里程碑与 PRD 一致。

### 2.6 早教 Tab（已出生）

- 底部 Tab 文案：**早教**（非「陪伴」）。
- 子 Tab：**本周计划 / 游戏库 / 我的计划**。
- 可加入计划、打卡「玩过啦」。

### 2.7 我的 Tab（已出生）

- 档案卡：月龄周龄 + **出生第 N 天**（非仅预产期文案）。
- 区块标题：**成长数据**（非「孕期准备」）。
- 周报卡片：横向封面 + 文案 + 底部按钮，布局不换行竖排。
- 菜单：数据导出、补录、AI 历史；**无**「胎教收藏」（或改为出生后相关入口）。

### 2.8 AI 助手

- 预设问题按 `profileMode` 区分（育儿 vs 孕期）。
- 安全围栏词库分孕期/育儿。

---

## 3. 现状问题与根因（本次用户反馈）

| 现象 | 根因 |
|------|------|
| 顶栏仍像预产期 / 显示「待产宝宝」 | 首页 dashboard 未刷新；或宝宝名未改仍为默认名；`profileMode` 缓存未让位于 `birthDate` |
| 底部仍为「陪伴」 | `custom-tab-bar` 写死文案，未随模式更新 |
| 我的页仍「孕期准备」 | `activeBabyIsDue` 未优先判断 `birthDate`；`listBabies` 后未回写 Context |
| 成长数据样式错乱 | `.reportBody` 使用 `flex-wrap` + `.reportButton` 固定 `margin-left`，窄屏下文案被压成竖条 |

---

## 4. 合理性评估

| 模块 | 合理性 | 说明 |
|------|--------|------|
| 转出生独立页 | ✅ | 符合重大状态切换，需确认生日与告知 |
| 保留预产期字段 | ✅ | 便于回顾，不影响周龄计算 |
| 默认名「待产宝宝」 | ⚠️ | 转出生后应引导改名（成功页可增加「去编辑档案」） |
| 陪伴 vs 早教 双文案 | ✅ | 降低孕期焦虑，出生后回归「早教」心智 |
| 我的页双列菜单 | ✅ | 信息密度高；成长卡片需独立一行布局 |
| 周报仅出生后 | ✅ | 与 PRD 一致；孕期用「待产准备」占位合理 |

---

## 5. 优化建议（后续迭代）

1. ~~**转出生成功页**：增加「修改宝宝昵称」入口，避免长期显示「待产宝宝」。~~（已实现：默认小名时展示改名输入框）
2. **全局刷新**：`emitBabyProfileChanged` 时清除首页 Redis 缓存键（若前端可触发）或强制 `loadDashboard` 无 silent。
3. **周龄一次性拉取**：转出生后 `getBabyWeekAge` 各 Tab 共享，避免顶栏短暂不一致。
4. **E2E 冒烟**：`docs/born-mode-smoke-test.md` 覆盖 转出生 → 五 Tab 巡检。
5. **Mermaid**：补充 `已出生模式全链路体验蓝图.mermaid` 与代码同步（spec-first）。

---

## 6. 实施 TodoList（开发）

- [x] 文档：本文档
- [x] `utils/baby-profile-mode.ts`：统一模式判定
- [x] `CurrentBabyState.birthDate` + `resolveCurrentBaby` / `mine.loadBabies` 全量同步
- [x] `custom-tab-bar`：`早教` / `陪伴` 随 Storage 中宝宝档案切换
- [x] `emitBabyProfileChanged` / 各 Tab `useDidShow` 消费并刷新
- [x] `mine`：成长数据区布局修复 + `activeBabyIsDue` 修正
- [x] `birth-transition`：清早教周计划缓存 + 同步 TabBar
- [ ] 冒烟：转出生后首页 / 成长 / 早教 / 我的 目检（需真机）

---

## 7. 关键文件索引

| 能力 | 路径 |
|------|------|
| 转出生 | `client/src/pages/prenatal/birth-transition/index.tsx` |
| 模式切换事件 | `client/src/utils/baby-profile-changed.ts` |
| 自定义 Tab | `client/src/custom-tab-bar/index.js` |
| 我的页 | `client/src/pages/mine/index.tsx` |
| 首页容器 | `client/src/pages/index/hooks/use-home-page.ts` |
| 早教容器 | `client/src/pages/early-edu/hooks/use-early-edu-page.ts` |
| 后端模式 | `server/src/modules/baby/baby-profile.util.ts` |
