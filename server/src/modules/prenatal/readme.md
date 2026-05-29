# Prenatal 模块

## 说明

预产期模式下的孕期周内容读取、待产包清单与用户勾选持久化。

## 接口

| 方法 | 路径 | 说明 |
| ---- | ---- | ---- |
| GET | `/api/prenatal/weeks/:week` | 指定孕周科普内容 |
| GET | `/api/prenatal/hospital-bag` | 待产包清单及勾选状态 |
| PATCH | `/api/prenatal/hospital-bag/:itemCode` | 更新勾选 |

## 内容包

- `server/content/prenatal/prenatal-weeks.1-40.json`
- `server/content/prenatal/hospital-bag-checklist.json`

生成脚本：`node server/scripts/generate-prenatal-content.mjs`
