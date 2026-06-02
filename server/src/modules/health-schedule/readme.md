# 健康日程模块（疫苗 + 儿保）

## 职责

- 从 `server/content/health-schedule/definitions.json` 同步标准库
- 按宝宝 `birth_date` 生成 `baby_health_schedule_items`
- 为首页 `todayActions` 提供动态疫苗/儿保待办
- 支持标记完成、跳过、推迟；提醒 mock 日志附带 `scheduleItems`

## 接口

| 方法 | 路径 |
|------|------|
| GET | `/api/health-schedule/definitions` |
| GET | `/api/health-schedule/baby/items?babyId=` |
| GET | `/api/health-schedule/baby/summary?babyId=` |
| GET | `/api/health-schedule/baby/upcoming?babyId=` |
| GET | `/api/health-schedule/baby/:babyId/preferences` |
| POST | `/api/health-schedule/baby/:babyId/preferences/preview` |
| PATCH | `/api/health-schedule/baby/:babyId/preferences` |
| POST | `/api/health-schedule/baby/:babyId/items` |
| POST | `/api/health-schedule/baby/:babyId/generate` |
| PATCH | `/api/health-schedule/items/:itemId` |

## 生成时机

- 已出生建档 / 修改出生日 / 转出生后：`BabyService` 调用 `regenerateSchedule`
- 首次访问日程或首页：若无任何实例则 `ensureScheduleForBaby` 自动生成

## 五联互斥

默认启用五联时，跳过 `ipv_dose1/2` 与 `dtap_dose1/2/3` 的生成（见 `baby_health_plan_preferences.use_pentavalent_replacement`）。
