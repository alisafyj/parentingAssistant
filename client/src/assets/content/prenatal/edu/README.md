# 胎教活动封面

每条胎教活动一张图，与活动 `code` 一一对应。

| 项 | 说明 |
| --- | --- |
| JSON 字段 | `coverImage: "/assets/content/prenatal/edu/prenatal_edu_w28_music.png"` |
| TOS / CDN 对象键 | `assets/content/prenatal/edu/{code}.png` |
| 公网示例 | `https://xiaoyouyuer.tos-cn-beijing.volces.com/assets/content/prenatal/edu/{code}.png` |
| 小程序加载 | `TARO_APP_MEDIA_CDN` + `CDN_ASSET_PREFIXES` 含 `/assets/content/prenatal/` |

## 运营流程

1. 设计稿按 `{code}.png` 命名（61 条见 `server/content/prenatal/prenatal-early-edu.by-week.json`）。
2. 上传到对象存储路径 `assets/content/prenatal/edu/{code}.png`。
3. 同步内容包路径：

```bash
cd server
npm run media:prenatal-edu:sync-cdn
```

胎教元数据在 **内容包 JSON**；接口经 `TransformInterceptor` 自动拼 CDN。

**比例**：人物封面建议 **3:2 横图（如 1536×1024）**，列表为方形容器 + `aspectFill`，会裁切两侧，不会拉伸。
