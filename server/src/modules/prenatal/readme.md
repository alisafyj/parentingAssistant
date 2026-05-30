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
- `server/content/prenatal/prenatal-early-edu.by-week.json`（孕 **1–40** 周胎教）

| 方法 | 路径 | 说明 |
| ---- | ---- | ---- |
| GET | `/api/prenatal/edu-activities/:code` | 胎教活动详情 |

生成脚本：

- `node server/scripts/generate-prenatal-content.mjs`（孕周科普 + 待产包）
- `node server/scripts/generate-prenatal-early-edu.mjs`（合并 1–27 + 28–40 输出 JSON）
- 编辑 `server/scripts/prenatal-early-edu-weeks-1-27.mjs` 维护早中期内容
