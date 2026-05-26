# 内容包导入模块

## 模块说明

将结构化 JSON 内容包校验后 upsert 到 `games` / `food_items` 表，替代「仅表空时 seed 一次」的模式。

## 目录结构

```text
src/content/
├── types/content-pack.types.ts      # 内容包 TypeScript 类型
├── validate-content-pack.util.ts    # 校验 reviewStatus、必填字段
├── import-content.util.ts           # upsert 逻辑（按 code）
└── packs/
    ├── games-phase1.pack.ts         # Phase1 游戏 50 条
    └── foods-phase1.pack.ts         # Phase1 辅食 30 条

server/content/                      # 导出的 JSON 与资料说明
├── games/games.0-12m.phase1.json
├── games/ai-illustration-prompts.json
├── games/ai-illustration-prompts.csv
├── games/ai-illustration-workflow.md
├── foods/food-items.4-12m.phase1.json
├── media-manifest.json
└── */sources.md

scripts/import-content.ts            # CLI 入口
```

## 导入命令

```bash
cd server
npm run import:games:dry    # 预览游戏导入
npm run import:games        # 正式导入游戏
npm run import:foods:dry    # 预览辅食导入
npm run import:foods        # 正式导入辅食
npm run content:export-json # 从 pack 导出 JSON 文件
npm run media:games:prompts # 导出每条游戏独立封面图 AI 提示词
```

## 核心规则

- 仅 `reviewStatus=approved` 的记录可导入
- 以 `code` 为 upsert 键，不删除库内已有记录
- C 端 API 仅返回 `reviewStatus=approved` 且 `status=published` 的内容

## 游戏独立封面图

- 每条游戏封面路径固定为 `/assets/content/games/{code}/cover.png`
- 本地文件放在 `client/src/assets/content/games/{code}/cover.png`
- 提示词清单由 `npm run media:games:prompts` 生成
- 详细流程见 `server/content/games/ai-illustration-workflow.md`
- 前端使用 `ContentCoverImage` 兜底，图片缺失时不会显示破图
