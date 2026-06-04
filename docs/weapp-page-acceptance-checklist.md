# 小程序页面级手工验收清单

> 目标：在微信开发者工具中按页面核对登录态、无宝宝、born、due、空态、错误态，作为接口冒烟之外的页面级验收依据。
> 本清单不记录真实用户、宝宝姓名、openid、token 或任何密钥。

## 页面清单

当前 `client/src/app.config.ts` 共 33 个页面，无分包。

| 页面 | 主要场景 | 登录态 | 无宝宝 | born | due | 空态/错误态 | 当前覆盖 |
|---|---|---:|---:|---:|---:|---:|---|
| `pages/welcome/index` | 欢迎、微信登录、游客入口 | ✅ | ✅ | - | - | ⚠️ | 部分 |
| `pages/legal/privacy/index` | 隐私政策 | - | - | - | - | ⚠️ | 待补 |
| `pages/legal/terms/index` | 用户协议 | - | - | - | - | ⚠️ | 待补 |
| `pages/legal/disclaimer/index` | 医疗免责声明 | - | - | - | - | ⚠️ | 待补 |
| `pages/baby/create/index` | 宝宝建档 born/due | - | ✅ | ✅ | ✅ | ⚠️ | 接口+手工核心已测，页面边界待补 |
| `pages/index/index` | 首页行动建议 | ✅ | ✅ | ✅ | ✅ | ⚠️ | 接口已测，页面待补 |
| `pages/growth/index` | 成长记录总页 | ✅ | ⚠️ | ✅ | ✅ | ⚠️ | 接口已测，页面待补 |
| `pages/growth/solid-food/index` | 辅食计划/打卡 | ✅ | ✅ | ✅ | ⚠️ | ✅ | 接口已测，页面待补 |
| `pages/growth/milestones/index` | 里程碑技能树 | ✅ | ✅ | ✅ | ✅ | ✅ | 文档覆盖，页面待复核 |
| `pages/growth/sleep-pattern/index` | 睡眠规律 | ⚠️ | ⚠️ | ⚠️ | ⚠️ | ⚠️ | 待补 |
| `pages/growth/prenatal-ultrasound-edit/index` | 产检超声编辑 | ⚠️ | ⚠️ | - | ✅ | ⚠️ | 待补 |
| `pages/growth/prenatal-ultrasound-detail/index` | 产检超声详情 | ⚠️ | ⚠️ | - | ✅ | ⚠️ | 待补 |
| `pages/growth/prenatal-ultrasound-trend/index` | 产检趋势 | ⚠️ | ⚠️ | - | ✅ | ⚠️ | 待补 |
| `pages/growth/care-topics/index` | 育儿知识列表 | ⚠️ | ⚠️ | ✅ | ✅ | ⚠️ | 待补 |
| `pages/growth/care-topic-detail/index` | 育儿知识详情 | ⚠️ | ⚠️ | ✅ | ✅ | ⚠️ | 待补 |
| `pages/ai-assistant/index` | AI 问答、紧急词、语音入口 | ✅ | ✅ | ✅ | ✅ | ✅ | 接口已测，页面待复核 |
| `pages/ai-assistant/history/index` | AI 历史 | ✅ | ✅ | ✅ | ✅ | ✅ | 接口已测，页面待复核 |
| `pages/early-edu/index` | 早教首页/计划/我的 | ✅ | ✅ | ✅ | ✅ | ✅ | 接口已测，页面待复核 |
| `pages/mine/index` | 我的首页 | ✅ | ✅ | ✅ | ✅ | ⚠️ | 文档覆盖，页面待复核 |
| `pages/mine/baby-edit/index` | 宝宝资料编辑 | ✅ | - | ✅ | ✅ | ✅ | 接口已测，页面待复核 |
| `pages/prenatal/hospital-bag/index` | 待产包 | ✅ | ⚠️ | - | ✅ | ✅ | 接口已测，页面待复核 |
| `pages/prenatal/week-detail/index` | 孕周详情 | ✅ | ⚠️ | - | ✅ | ✅ | 接口已测，页面待复核 |
| `pages/prenatal/birth-transition/index` | 转出生向导 | ✅ | - | - | ✅ | ✅ | 接口已测，页面待复核 |
| `pages/prenatal/prenatal-edu-detail/index` | 胎教详情 | ✅ | ⚠️ | - | ✅ | ✅ | 接口已测，页面待复核 |
| `pages/mine/reminders/index` | 提醒设置 | ✅ | ⚠️ | ✅ | ✅ | ✅ | 接口已测，页面待复核 |
| `pages/health/vaccine-schedule/index` | 疫苗/体检日程 | ✅ | ⚠️ | ✅ | ⚠️ | ⚠️ | 接口已测，页面待补 |
| `pages/health/vaccine-schedule/settings/index` | 健康日程偏好 | ✅ | ⚠️ | ✅ | ⚠️ | ⚠️ | 接口已测，页面待补 |
| `pages/health/vaccine-schedule/add/index` | 自定义健康日程 | ✅ | ⚠️ | ✅ | ⚠️ | ⚠️ | 接口已测，页面待补 |
| `pages/mine/reports/detail/index` | 报告详情 | ✅ | ⚠️ | ✅ | ✅ | ✅ | 接口已测，页面待复核 |
| `pages/mine/export/index` | 数据导出 | ✅ | ⚠️ | ✅ | ✅ | ✅ | 接口已测，页面待复核 |
| `pages/mine/settings/index` | 设置 | ✅ | ✅ | ✅ | ✅ | ⚠️ | 待补 |
| `pages/mine/skin/index` | 皮肤/主题 | ✅ | ✅ | ✅ | ✅ | ⚠️ | 待补 |
| `pages/mine/help/index` | 帮助 | ✅ | ✅ | ✅ | ✅ | ⚠️ | 待补 |

## 必测状态矩阵

### A. 未登录 / 游客态

- 欢迎页：微信登录按钮、游客入口、协议/隐私入口可点击。
- 游客进入首页/成长/AI/早教/我的：展示示例或登录引导，不应出现真实用户数据。
- 游客触发写操作：应引导登录，不应静默失败。
- 法律页：可从欢迎页/设置页进入，返回路径正常。

### B. 登录但无宝宝

- 首页、成长、AI、早教、我的：统一引导创建宝宝档案。
- 建档页：born/due 两种模式表单可切换。
- 建档失败：缺姓名、缺日期、非法日期应有明确提示。

### C. born 宝宝

- 首页：周龄、行动建议、健康日程、早教卡片、成长入口正常。
- 成长：喂养、睡眠、生长记录、睡眠规律、里程碑、辅食、关爱话题入口正常。
- AI：普通提问、紧急词提示、历史空态/列表、语音按钮边界正常。
- 早教：本周计划、游戏详情、加入/取消/互动状态更新正常。
- 我的：宝宝资料、提醒、报告、导出、设置、帮助正常。
- 健康日程：列表、筛选、设置、自定义新增、完成/跳过/延期状态正常。

### D. due 宝宝

- 首页：孕周文案和待产行动建议正常，不应显示已出生专属周龄误导。
- 成长：孕期内容、产检超声、胎教、待产包入口正常。
- AI：预产期模式预设问题和医疗边界提示正常。
- 早教：due 模式计划/胎教内容入口正常。
- 出生转换：必须由用户明确填写出生日期后转换，不允许静默切换。
- 转出生后：首页/成长/AI/早教/我的均刷新为 born 模式。

### E. 错误态 / 空态

- 网络失败：页面显示可重试提示，不应白屏。
- 401：跳登录或登录过期提示。
- 403：显示无权限提示，不应泄露目标宝宝数据。
- 404：显示资源不存在/已删除提示。
- 空列表：AI 历史、早教我的计划、报告列表、导出任务、试敏记录应有空态。

## 小程序手工验收顺序建议

1. 清缓存后打开小程序：欢迎页、法律页、游客态。
2. 微信登录：无宝宝引导和建档页。
3. 创建 due 宝宝：首页、孕周详情、待产包、胎教详情、出生转换边界。
4. 转 born：确认所有主 Tab 模式刷新。
5. born 主链路：首页 → 成长 → AI → 早教 → 我的。
6. 二级页：辅食、里程碑、睡眠规律、健康日程、提醒、报告、导出、设置/皮肤/帮助。
7. 断网或接口异常模拟：至少首页、AI、成长、我的各 1 次。
