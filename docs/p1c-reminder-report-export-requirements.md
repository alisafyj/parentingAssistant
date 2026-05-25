# P1-C 提醒 · 报告 · 导出 需求确认稿

> 确认日期：2026-05-25  
> 决策：周报 **Bull 周一定时生成**；导出 **服务端 JSON/CSV 文件**；订阅模板 **暂无，偏好+授权+mock 日志**

## 1. 提醒管理（NEXT-11）

- 入口：`我的 → 提醒管理`
- 三类开关：疫苗提醒、儿保提醒、每日总结
- 提前时间：当天 / 提前 1 天
- 开启时调用 `Taro.requestSubscribeMessage`；拒绝则回滚开关并提示
- 模板 ID 从环境变量读取，未配置时仅持久化偏好 + 写 mock 推送日志
- 实体：`reminder_preferences`、`reminder_push_logs`

### API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/reminder/preferences?babyId=` | 获取偏好 |
| PATCH | `/api/reminder/preferences?babyId=` | 更新偏好 |

## 2. 成长报告（NEXT-12）

- Bull 队列 `report-weekly`：每周一 06:00 为所有已出生宝宝生成**上一自然周**周报
- 聚合：喂养、睡眠、生长、里程碑达成、早教互动
- 实体：`report_records`（snapshot jsonb）
- 满 1 岁：同一聚合逻辑生成 `annual` 类型（P1 先支持接口与类型，触发可懒生成）

### API

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/report/baby/:babyId/weekly/latest` | 最新周报摘要 |
| GET | `/api/report/baby/:babyId/reports/:reportId` | 报告详情 |
| GET | `/api/report/baby/:babyId/reports` | 历史列表（分页） |

## 3. 数据导出（NEXT-13）

- 范围：近 7 天 / 近 30 天 / 自定义日期
- 格式：JSON、CSV
- Bull 队列 `export` 异步写文件至 `storage/exports/`
- 实体：`export_jobs`

### API

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/export/baby/:babyId/jobs` | 创建导出任务 |
| GET | `/api/export/jobs/:jobId` | 查询状态 |
| GET | `/api/export/jobs/:jobId/download` | 下载文件 |

## 4. 环境变量

```env
# 微信订阅消息模板（暂未申请可留空）
WECHAT_SUBSCRIBE_TEMPLATE_VACCINE=
WECHAT_SUBSCRIBE_TEMPLATE_CHECKUP=
WECHAT_SUBSCRIBE_TEMPLATE_DAILY_SUMMARY=

# 导出文件目录
EXPORT_STORAGE_DIR=storage/exports
```

## 5. 验收口径

- 游客不可访问提醒/导出/报告写操作
- 导出文件仅包含当前用户有权限的宝宝数据
- 拒绝订阅授权后开关保持关闭
- 周报 Cron 幂等：同一宝宝同一周期不重复生成
