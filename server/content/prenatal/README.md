# 预产期内容包

| 文件 | 说明 |
| ---- | ---- |
| `prenatal-weeks.1-40.json` | 孕 1–40 周首页/详情科普 |
| `hospital-bag-checklist.json` | 待产包清单 |
| `prenatal-early-edu.by-week.json` | 孕 **1–40** 周胎教（早教 Tab「本周胎教」） |
| `fetal-growth-standards.zh.json` | 胎儿生长百分位参考表 |

## 胎教内容运营

1. 编辑 `server/scripts/prenatal-early-edu-weeks-1-27.mjs`（1–27 周）或 `generate-prenatal-early-edu.mjs` 内 `LATE_WEEK_PLANS`（28–40 周）
2. 在 `server` 目录运行：`node scripts/generate-prenatal-early-edu.mjs`
3. 封面占位：`node scripts/copy-prenatal-edu-covers.mjs`（输出到 `client/src/assets/content/prenatal/edu/`）
4. 确认每条 `reviewStatus: approved` 后部署

密度约定：1–15 周每周 1 条；16–27 周每周 1–2 条；28–40 周每周 2–4 条。
