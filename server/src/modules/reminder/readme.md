# reminder 模块

## 说明

管理用户对疫苗、儿保、每日总结的订阅偏好；模板 ID 未配置时写 mock 推送日志。

## 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/reminder/preferences?babyId=` | 获取偏好 |
| PATCH | `/api/reminder/preferences?babyId=` | 更新偏好 |

## 环境变量

- `WECHAT_SUBSCRIBE_TEMPLATE_VACCINE`
- `WECHAT_SUBSCRIBE_TEMPLATE_CHECKUP`
- `WECHAT_SUBSCRIBE_TEMPLATE_DAILY_SUMMARY`

## 表

- `reminder_preferences`
- `reminder_push_logs`
