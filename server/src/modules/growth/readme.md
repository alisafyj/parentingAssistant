# Growth 模块

## 模块说明

Growth 模块负责成长管理数据：喂养、睡眠、生长曲线，以及 P1-B 新增的里程碑技能树。里程碑定义读取 `milestone_events`，宝宝个人达成状态写入 `baby_milestones`。

## 里程碑接口

- `GET /api/growth/baby/:babyId/milestones/tree`
  - 返回宝宝当前技能树、五大能力分支、节点状态与统计。
  - 支持预产期模式空态。
- `POST /api/growth/baby/:babyId/milestones/:milestoneId/achieve`
  - 点亮节点，写入 `baby_milestones`。
  - 同一个宝宝同一个节点只记录一次。
  - 清理 `milestone_tree` 与 `home_dashboard` 缓存。

## 种子数据

- `data/milestone-events.seed.ts`：0-12 月五大能力 35 个首版节点。
- `milestone-events.seed.ts`：按 `milestoneCode` 幂等写入，避免重复。

## 首页联动

`HomeService` 通过 `MilestoneService.buildHomeMilestoneCard()` 获取首页里程碑卡片；首页「已发生」与技能树页面点亮均调用同一服务，避免状态不一致。
