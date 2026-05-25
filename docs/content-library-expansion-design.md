# 小周育儿 · 游戏库与辅食库内容扩容设计

> 适用范围：早教游戏库 `games`、辅食食物库 `food_items`、由食物库生成的本周辅食计划 `meal_plans`。  
> 目标：在不建设后台配置系统的前提下，支持批量内容采集、审核、媒体资源绑定、增量导入和分阶段扩容。

## 1. 背景与现状

当前内容库已经跑通主流程，但数据量偏小：

- 游戏库：登录态从后端 `games` 表读取，初始数据来自 `server/src/modules/education/data/games.seed.ts`。
- 辅食库：登录态从后端 `food_items` 表读取，初始数据来自 `server/src/modules/nutrition/data/food-items.seed.ts`。
- 游客态：早教页和辅食页分别使用前端示例数据 `guest-games.ts`、`sample-solid-food.ts`。

现有 seed 逻辑是“表为空才写入一次”，适合 P0 联调，不适合后续持续追加、修订和批量替换内容。因此后续应从“代码种子数据”升级为“内容包 + 校验 + 导入脚本”的方式。

## 2. 总体策略

采用四层链路：

1. **资料来源层**：AAP、CDC、WHO、NHS、中国营养学会、国家卫健委、儿保指南等公开权威资料。
2. **内容草稿层**：用 JSON/CSV/Excel 维护结构化内容，不直接复制原文，而是基于资料改写为产品文案。
3. **审核与媒体层**：每条内容标记来源、审核状态、媒体资源 URL，图片/视频走对象存储或 CDN。
4. **导入发布层**：脚本按稳定唯一 `code` 增量 upsert 到数据库，只发布审核通过的数据。

推荐目录：

```text
server/content/
  games/
    games.0-12m.phase1.json
    games.0-12m.phase2.json
    sources.md
  foods/
    food-items.4-12m.phase1.json
    food-items.4-12m.phase2.json
    sources.md
  media-manifest.json
```

## 3. 内容来源规范

### 3.1 游戏库来源

游戏内容应优先参考：

- AAP / HealthyChildren：趴卧、运动发展、安全照护、亲子互动。
- CDC Milestones：各月龄发育能力与观察点。
- NHS：婴儿活动、安全睡眠、日常照护建议。
- 国家卫健委/妇幼保健资料：中文用户更熟悉的育儿科普口径。
- 儿保科普、早教活动书籍目录：只用于主题灵感，不直接复制内容。

写作要求：

- 不写诊断结论。
- 不使用“必须训练到会”“一定要完成”等焦虑表达。
- 每条游戏必须有安全提示。
- 涉及趴卧、坐、站、翻身、抓握食物等动作时，必须强调全程看护。
- `sourceName/sourceUrl` 保留依据，方便后续人工审核。

### 3.2 辅食库来源

辅食内容应优先参考：

- 中国居民膳食指南、中国营养学会。
- WHO / UNICEF complementary feeding。
- AAP / HealthyChildren 辅食与过敏引入建议。
- NHS Start for Life。
- 国家卫健委和儿保相关公开资料。

写作要求：

- 不承诺治疗或改善疾病。
- 不给出医疗诊断。
- 过敏风险只做风险分级和观察提示。
- 首次添加建议强调“少量、单一、观察 2-3 天”。
- 对蛋、鱼、奶、豆制品等中高敏食材保留咨询医生提示。

## 4. 游戏库数据模型设计

### 4.1 建议新增字段

当前 `Game` 已有 `title/module/description/purpose/minAgeMonth/maxAgeMonth/minAgeWeek/maxAgeWeek/materials/steps/tips/safetyTips/source/coverImage/status` 等字段。扩容时建议补充：

| 字段 | 类型 | 说明 |
|------|------|------|
| `code` | string | 稳定唯一编码，用于导入 upsert 和内容版本追踪 |
| `videoUrl` | string nullable | 游戏演示视频 URL，可先为空 |
| `galleryImages` | jsonb nullable | 详情页多图示意，后续使用 |
| `sourceName` | string nullable | 来源名称，替代或补充当前 `source` |
| `sourceUrl` | string nullable | 来源链接 |
| `reviewStatus` | enum/string | `draft/pending/approved/rejected` |
| `contentVersion` | string nullable | 内容版本，例如 `game-v1` |

短期可以先不改详情页 UI，但数据库字段应预留，避免后续内容重新导入。

### 4.2 JSON 内容包字段

```json
{
  "code": "gross_tummy_tracking_w004_w024",
  "title": "趴卧追视",
  "module": "gross_motor",
  "description": "让宝宝清醒时短时间趴卧，用高对比玩具缓慢引导视线左右移动。",
  "purpose": "帮助练习抬头、颈部力量和视觉追踪。",
  "minAgeWeek": 4,
  "maxAgeWeek": 24,
  "minAgeMonth": 1,
  "maxAgeMonth": 6,
  "durationMin": 5,
  "materials": "软垫、高对比卡片或颜色鲜艳的摇铃",
  "steps": [
    { "title": "准备", "desc": "选择宝宝清醒、精神较好的时间，让宝宝趴在平坦软垫上。" },
    { "title": "引导", "desc": "家长在宝宝前方缓慢移动玩具，鼓励宝宝抬头和追视。" },
    { "title": "结束", "desc": "宝宝烦躁、哭闹或疲劳时停止。" }
  ],
  "tips": "避免刚喂奶后立即趴卧练习。",
  "safetyTips": ["必须全程看护", "不要让宝宝趴睡", "口鼻被遮挡或宝宝不适时立即停止"],
  "abilityTags": ["大运动", "视觉追踪"],
  "coverImage": "https://cdn.example.com/games/gross_tummy_tracking/cover.png",
  "videoUrl": "https://cdn.example.com/games/gross_tummy_tracking/demo.mp4",
  "sourceName": "AAP Tummy Time Guidance",
  "sourceUrl": "https://www.healthychildren.org/",
  "reviewStatus": "approved",
  "contentVersion": "game-phase1"
}
```

### 4.3 游戏数量规划

120 条只够早期体验，不适合作为完整 0-1 岁游戏库。建议按周龄精度扩容：

| 阶段 | 目标数量 | 覆盖范围 | 说明 |
|------|----------|----------|------|
| Phase 1 | 50 条 | 0-12 月基础可用 | 每模块 10 条，先跑通导入和详情 |
| Phase 2 | 150 条 | 0-12 月较完整 | 每模块 30 条，支持月龄筛选不空 |
| Phase 3 | 300 条 | 0-12 月细化推荐 | 每模块 60 条，按周龄段覆盖 |
| Phase 4 | 520 条 | 52 周 × 5 模块 × 2 条 | 每周每模块至少 2 个候选，适合长期运营 |
| Phase 5 | 800-1000 条 | 0-3 岁扩展 | 支持 1-3 岁内容和个性化推荐 |

推荐从 Phase 1 开始，不直接生成 500+ 条。先验证字段、导入、列表性能、详情展示和审核口径，再扩容。

### 4.4 游戏编码规则

```text
{module_short}_{topic_slug}_w{minWeek}_w{maxWeek}
```

示例：

- `gross_tummy_tracking_w004_w024`
- `fine_rattle_grasp_w008_w036`
- `lang_vowel_turn_taking_w004_w052`

模块缩写：

| 模块 | 缩写 |
|------|------|
| `gross_motor` | `gross` |
| `fine_motor` | `fine` |
| `language` | `lang` |
| `cognitive` | `cog` |
| `social_emotional` | `social` |

## 5. 辅食库数据模型设计

### 5.1 建议新增字段

当前 `FoodItem` 已有 `name/category/minAgeMonth/maxAgeMonth/stage/allergenLevel/imageUrl/introTip/status/sortOrder`。扩容时建议补充：

| 字段 | 类型 | 说明 |
|------|------|------|
| `code` | string | 稳定唯一编码，用于导入 upsert |
| `nutritionNote` | text nullable | 营养说明，避免医疗化 |
| `prepareMethod` | text nullable | 处理方式 |
| `firstTryAmount` | string nullable | 首次建议量，例如 `1-2 小勺` |
| `avoidWhen` | jsonb nullable | 暂缓添加条件 |
| `safetyTips` | jsonb nullable | 安全提示 |
| `sourceName` | string nullable | 来源名称 |
| `sourceUrl` | string nullable | 来源链接 |
| `reviewStatus` | enum/string | `draft/pending/approved/rejected` |
| `contentVersion` | string nullable | 内容版本 |

### 5.2 JSON 内容包字段

```json
{
  "code": "food_iron_rice_cereal",
  "name": "强化铁米粉",
  "category": "grain",
  "minAgeMonth": 4,
  "maxAgeMonth": 12,
  "stage": "puree",
  "allergenLevel": "low",
  "introTip": "从稀糊开始，少量尝试，连续观察 2-3 天。",
  "nutritionNote": "强化铁米粉常作为初期辅食之一，可帮助补充铁。",
  "prepareMethod": "按说明用温水或母乳/配方奶调成细腻糊状。",
  "firstTryAmount": "1-2 小勺",
  "avoidWhen": ["宝宝明显不适", "近期腹泻或发热", "医生建议暂缓添加辅食"],
  "safetyTips": ["不要强迫进食", "首次添加只尝试一种新食材", "出现皮疹、呕吐、腹泻等异常应暂停并咨询医生"],
  "sortOrder": 10,
  "imageUrl": "https://cdn.example.com/foods/iron_rice_cereal.png",
  "sourceName": "中国居民膳食指南 / WHO Complementary Feeding",
  "sourceUrl": "",
  "reviewStatus": "approved",
  "contentVersion": "food-phase1"
}
```

### 5.3 辅食数量规划

| 阶段 | 目标数量 | 覆盖范围 |
|------|----------|----------|
| Phase 1 | 30 条 | 4-12 月常见低/中敏食材 |
| Phase 2 | 80 条 | 主流家庭常见食材 |
| Phase 3 | 150 条 | 细分蔬果、谷物、蛋白、乳制品 |
| Phase 4 | 250 条 | 1 岁内复习食材 + 1-3 岁扩展 |

辅食库不建议一开始追求极大数量。计划生成更依赖“安全、常见、可持续复习”的高质量食材池。

## 6. 媒体资源设计

图片和视频不入库保存二进制，只保存 URL 或资源 key。

推荐字段：

- `coverImage`：游戏封面图。
- `videoUrl`：游戏演示视频。
- `galleryImages`：步骤图或多图。
- `imageUrl`：食材图。

媒体文件建议放对象存储或 CDN：

```text
cdn/
  games/
    gross_tummy_tracking_w004_w024/
      cover.png
      demo.mp4
  foods/
    food_iron_rice_cereal.png
```

小程序上线前必须把 CDN 域名加入微信小程序合法域名。

短期可先使用统一插画占位：

- 游戏封面用模块插画或 AI 生成插画。
- 视频字段先为空。
- 涉及婴儿动作姿势的视频必须人工审核后再上线。

## 7. 导入脚本设计

建议新增脚本：

```bash
npm run import:games -- server/content/games/games.0-12m.phase1.json
npm run import:foods -- server/content/foods/food-items.4-12m.phase1.json
```

导入规则：

1. 读取 JSON 内容包。
2. 用 DTO 或 schema 校验字段。
3. 只导入 `reviewStatus = approved` 的内容。
4. 用 `code` 作为唯一键进行 upsert。
5. 不删除数据库中已有内容，避免误删运营数据。
6. 输出导入报告：新增数、更新数、跳过数、错误行。
7. 导入后清理相关 Redis 缓存：
   - 游戏：`baby:{bid}:weekly_plan:*`、`baby:{bid}:home_dashboard:*`
   - 辅食：`baby:{bid}:solid_food_weekly_plan:*`、`baby:{bid}:home_dashboard:*`

脚本应支持 dry-run：

```bash
npm run import:games -- --file server/content/games/games.0-12m.phase1.json --dry-run
```

## 8. 审核流程

内容状态：

```text
draft -> pending -> approved -> published
                  -> rejected
```

当前如果不新增 `published` 状态，也可以映射为：

- `reviewStatus = approved`
- `status = PUBLISHED`

审核清单：

- 月龄范围是否合理。
- 是否有来源依据。
- 是否存在医疗诊断或治疗承诺。
- 是否存在“必须/一定/保证”等强指令。
- 游戏是否包含安全提示。
- 辅食是否包含过敏和异常反应提示。
- 图片和视频姿势是否安全。
- 文案是否符合“育儿科普参考，不能替代医生诊断”的口径。

## 9. 与当前系统的关系

### 9.1 游戏计划生成

现有流程不需要改方向：

```text
宝宝周龄 -> games 表按模块和周龄筛选 -> 每模块取候选游戏 -> 写入 plans
```

扩容后需要优化“取 1 个”的策略，避免总是取最早创建的一条。建议后续改为：

- 优先取当前周龄最匹配的游戏。
- 排除宝宝最近已玩过的游戏。
- 同模块按 `sortOrder` 或内容权重轮换。
- 候选不足时回退到月龄范围。

### 9.2 辅食计划生成

现有流程继续保留：

```text
宝宝月龄 -> food_items 筛选 -> 排除异常反应食材 -> 写入 meal_plans
```

扩容后可优化：

- 同一新食物连续 2-3 天观察。
- 高敏食材默认不自动进入计划，改为家长主动选择或医生建议后添加。
- 已异常反应食材不再自动推荐。
- 熟悉食材作为复习项补足一周计划。

## 10. 分步落地计划

### Phase 0：设计与准备

- 新增本文档。
- 补充开发看板任务。
- 确认字段扩展方案。

### Phase 1：导入能力 MVP

- 给 `games`、`food_items` 增加 `code/sourceName/sourceUrl/reviewStatus/contentVersion`。
- 给 `games` 增加 `videoUrl/galleryImages`。
- 给 `food_items` 增加 `nutritionNote/prepareMethod/firstTryAmount/avoidWhen/safetyTips`。
- 新增导入脚本和 dry-run。
- 内容包先放：
  - 游戏 50 条。
  - 辅食 30 条。

### Phase 2：内容扩容与推荐优化

- 游戏扩到 150 条。
- 辅食扩到 80 条。
- 游戏计划生成改为候选轮换，不固定取第一条。
- 食物计划生成优化“新食物连续观察 + 熟悉食材复习”。

### Phase 3：高密度内容池

- 游戏扩到 300 条。
- 辅食扩到 150 条。
- 引入媒体素材清单和 CDN 上传流程。
- 前端详情页展示视频和步骤图。

### Phase 4：完整 0-1 岁内容池

- 游戏目标 520 条：52 周 × 5 模块 × 每模块 2 条候选。
- 辅食目标 250 条：覆盖 1 岁内复习和 1-3 岁扩展。
- 建立人工抽检表和版本发布记录。

## 11. 风险与边界

- 不能直接复制第三方文章、书籍或课程内容，应只参考事实依据并改写。
- AI 生成内容必须人工审核，尤其是婴儿动作、安全和辅食过敏相关内容。
- 视频内容风险高，早期建议先用图片和步骤文字。
- 大批量导入前必须 dry-run，并备份数据库。
- 内容字段扩展涉及数据库迁移，需要同步更新 `mermaid/实体关系图.mermaid`。

## 12. 下一步建议

优先做 Phase 1：

1. 建数据库迁移，补充稳定 `code` 和审核字段。
2. 做 JSON 导入脚本。
3. 生成第一批游戏 50 条、辅食 30 条内容包。
4. 跑通 dry-run、正式导入、列表、详情、计划生成。

