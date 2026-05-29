# 预产期模式冒烟测试

## 建档

- [ ] 选择「预产期」模式创建宝宝，首页展示倒计时与孕周导航
- [ ] 宝宝列表 `profileMode=due`，含 `daysUntilDue` / `pregnancyWeek`

## 首页（预产期）

- [ ] 切换孕周导航，卡片文案随周变化
- [ ] 待产包入口进入清单页，勾选后进度更新
- [ ] 预产期当天显示「宝宝已出生」引导
- [ ] 超过预产期 7 天显示加强提示（非诊断文案）

## 转出生

- [ ] 编辑档案填写出生日期后，首页切换为出生后周龄模式
- [ ] `expectedDate` 仍保留（历史字段）

## 模块空态（Phase 1）

- [ ] 辅食：周计划空态文案

## Phase 2：孕周详情与转出生

- [ ] 首页点击孕周 /「查看本周详情」进入 `pages/prenatal/week-detail`
- [ ] 锁定孕周点击 Toast「该孕周内容尚未解锁」
- [ ] 详情页 relatedActions：待产包 / AI / 转出生向导可跳转
- [ ] `pages/prenatal/birth-transition` 三步完成，保留 `expectedDate`
- [ ] 转出生后首页、成长、早教、AI 自动刷新（`baby-profile-changed`）

## Phase 2：AI / 成长 / 早教

- [ ] `GET /api/ai/preset-questions` 孕期 5 类预设，顶部 `babyLabel` 为倒计时文案
- [ ] 成长 Tab（预产期）：三 Tab 展示关注点卡片 +「去填写出生日期」
- [ ] 早教 Tab（预产期）：本周胎教列表只读，详情页无打卡按钮
- [ ] 游戏库仍可浏览，加入计划/打卡仍不可用

## 保护

- [ ] 已有喂养/睡眠/成长/早教记录时，禁止切回预产期模式
