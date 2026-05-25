# 早教服务端模块

## 模块说明

`EducationModule` 负责早教游戏库、本周计划、我的计划与互动记录。

## 目录结构

```text
education/
├── config/week-theme.config.ts      # 周龄主题映射
├── data/games.seed.ts               # P0 游戏库种子（表空时）
├── dto/                             # HTTP 入参
├── entities/                        # Game / Plan / GameLog 等实体
├── utils/                           # 纯函数与单测
├── education.controller.ts
├── education.service.ts
└── education-games.seed.ts

内容扩容（Phase1+）见 `src/content/readme.md` 与 `server/content/`。
```

## 状态机

- `planned`：系统按周龄生成，尚未加入我的计划。
- `joined`：用户加入我的计划。
- `interacted`：用户点击「我们玩过啦」，同时写入 `game_logs`。
- `skipped`：P1 跳过状态，P0 不提供入口。

## 接口

- `GET /api/education/weekly-plan`
- `GET /api/education/games`
- `GET /api/education/games/:id`（含 `videoUrl`、`galleryImages`、`sourceName`）

## 推荐策略

- 本周计划按模块取候选游戏，按 `sortOrder` 排序后以 `weekNumber % 候选数` 轮换，避免每周固定同一条。
- `GET /api/education/my-plan`
- `POST /api/education/plans/:id/join`
- `POST /api/education/plans/:id/leave`（取消加入，`joined` → `planned`）
- `POST /api/education/plans/:id/interact`

## 测试

```bash
cd server && npm test -- --testPathPattern=education
```
