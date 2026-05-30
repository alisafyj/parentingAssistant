# 胎教活动封面

每条胎教活动一张图，与活动 `code` 一一对应（**独立胎教素材**，不是早教游戏封面）。

| 项 | 说明 |
| --- | --- |
| JSON 字段 | `coverImage: "/assets/content/prenatal/edu/prenatal_edu_w28_music.png"` |
| CDN 对象键 | 与上相同路径（与 `media-manifest.json` 里游戏封面规则一致） |
| 小程序加载 | 默认**包内**路径；全量上 CDN 后可在 `media-url.constants.ts` 增加 `/assets/content/prenatal/` |

## 运营流程

1. 设计稿按 `{code}.png` 命名（61 条见 `server/content/prenatal/prenatal-early-edu.by-week.json`）。
2. 上传到对象存储（与早教游戏同一 CDN 桶），路径为  
   `assets/content/prenatal/edu/{code}.png`。
3. 无需改 JSON；路径已在 `generate-prenatal-early-edu.mjs` 里按 `code` 写好。

## 本地开发（可选）

未配置 CDN 或桶内尚无图时，可生成占位文件便于看布局：

```bash
node server/scripts/generate-prenatal-early-edu.mjs
node server/scripts/copy-prenatal-edu-covers.mjs   # 仅缺失时写 1×1 占位，不覆盖已有文件
```

配置了 `TARO_APP_MEDIA_CDN` 后，以 CDN 上的正式图为准；本目录占位可不进小程序包。

**不要**从 `assets/content/games/`（出生后早教游戏）复制封面——那是另一套内容，且游戏图已在 CDN 五类目录（`dayundong` 等）维护。
