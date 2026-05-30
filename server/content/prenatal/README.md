# 预产期内容包

| 文件 | 说明 |
| ---- | ---- |
| `prenatal-weeks.1-40.json` | 孕 1–40 周首页/详情科普 |
| `hospital-bag-checklist.json` | 待产包清单 |
| `prenatal-early-edu.by-week.json` | 孕 **28–40** 周胎教（早教 Tab「本周胎教」） |
| `fetal-growth-standards.zh.json` | 胎儿生长百分位参考表 |

## 胎教内容运营

1. 编辑 `server/scripts/generate-prenatal-early-edu.mjs` 内 `WEEK_PLANS`
2. 运行：`node server/scripts/generate-prenatal-early-edu.mjs`
3. 确认每条 `reviewStatus: approved` 后部署

孕 28 周前用户将看到「孕 28 周起可开始规律胎教」引导，不含周度差异化活动。
