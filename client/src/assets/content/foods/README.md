# 辅食食材插画

```text
client/src/assets/content/foods/{category}/{foodCode}.jpg
```

分类目录与 `FoodCategory` 一致：`grain` | `vegetable` | `fruit` | `protein` | `dairy`

CDN 公网路径示例：

```text
/assets/content/foods/dairy/food_cheese_soft.jpg
```

同步 JSON 与提示词路径：`cd server && npm run media:foods:sync-urls`  
导入数据库：`npm run import:foods`

提示词：`server/content/foods/ai-illustration-prompts.json`
