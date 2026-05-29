# 游戏独立封面图 AI 生成工作流

## 目标

每条游戏使用独立封面，不再按模块共用图片。

## 文件命名

每条游戏以 `code` 作为唯一目录名：

```text
client/src/assets/content/games/{code}/cover.png
```

示例：

```text
client/src/assets/content/games/gross_tummy_tracking_w004_w024/cover.png
```

数据库中对应 URL：

```text
/assets/content/games/{code}/cover.png
```

## 生成提示词

执行：

```bash
cd server
npm run media:games:prompts
```

输出：

```text
server/content/games/ai-illustration-prompts.json
server/content/games/ai-illustration-prompts.csv
```

CSV 可直接导入批量生成工具。每行包含：

- `code`：游戏唯一编码
- `title`：游戏标题
- `outputFile`：生成后应保存的文件路径
- `publicUrl`：写入数据库的 URL
- `prompt`：正向提示词
- `negativePrompt`：负向提示词

## 风格要求

- 温暖柔和的**扁平矢量**插画（非写实人像）
- 五官**极简**：点状眼、简化嘴型，优先侧脸/四分之三侧，**避免正脸大特写**
- 0-12 月宝宝 + 照护者互动场景
- 必须体现全程看护，不画宝宝独自在高处或危险环境
- 不出现文字、Logo、水印
- 不出现医疗诊断、治疗、医院器械场景
- 1:1 正方形构图，适配小程序卡片

## 面部畸变（常见问题）

Pollinations `flux` 在 512×512 下容易出现五官错位。处理建议：

1. 使用本文档更新后的提示词（已加强负向词）。
2. 对不满意的条目**单张重生成**（必须 `--force`，并换 seed）：

```bash
cd server
npm run media:games:prompts
IMAGE_GEN_SEED_SALT=retry2 npm run media:games:generate -- --code gross_tummy_tracking_w004_w024 --force
```

3. 多张重生成：把 `code` 写入 `server/content/games/regenerate-covers.txt`（每行一个），再执行：

```bash
while read -r code; do
  [ -z "$code" ] && continue
  IMAGE_GEN_SEED_SALT=retry2 npm run media:games:generate -- --code "$code" --force
done < server/content/games/regenerate-covers.txt
```

4. 仍不满意可换模型：`IMAGE_GEN_MODEL=turbo` 或配置 `dashscope` / `openai`（见下方环境变量）。
5. 人工抽检：游戏库随机翻 20 张，面部可接受后再 `import:games` 与上传 CDN。

## 批量生成（脚本）

无需 API Key 时可用 Pollinations（默认 `flux` 模型）：

```bash
cd server
npm run media:games:generate -- --force
```

生成完成后重启 `client` 的 `npm run dev:weapp`，让新图片复制进 `dist`。

可选环境变量：

- `IMAGE_GEN_PROVIDER=pollinations|dashscope|openai`（默认 pollinations）
- `IMAGE_GEN_MODEL=flux`（Pollinations 模型名）
- `DASHSCOPE_API_KEY` + `DASHSCOPE_IMAGE_MODEL=wanx-v1`
- `OPENAI_API_KEY` + `OPENAI_IMAGE_MODEL=dall-e-3`

常用参数：

- `--force`：覆盖已有 cover.png
- `--code xxx`：只生成单条
- `--limit 5`：只生成前 N 条
- `--delay 3000`：请求间隔毫秒

## 导入流程

1. 批量生成图片。
2. 按 `outputFile` 放到 `client/src/assets/content/games/{code}/cover.png`。
3. 执行：

```bash
cd server
npm run import:games
```

当前内容包已经按 `{code}/cover.png` 写入 `coverImage`，所以图片补齐后通常不需要再改数据库；重新导入只是确保库内 URL 与内容包一致。

## 验收

- 早教本周计划卡片显示独立封面。
- 游戏库卡片显示独立封面。
- 游戏详情顶部显示独立封面。
- 若某张图缺失，前端自动回退为 emoji，不显示破图。
