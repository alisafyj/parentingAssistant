# Nutrition 辅食模块

## 模块说明

本模块实现 P1-A「辅食搭建器」后端能力，围绕 0-1 岁宝宝的本周辅食排敏计划、食物库、已吃打卡与已尝试食物记录展开。

## 目录结构

- `entities/`：`FoodItem` 食物库、`MealPlan` 辅食计划实体。
- `enums/`：食物分类、阶段、过敏风险、计划状态、宝宝反应等枚举。
- `dto/`：本周计划、食物库、重新生成、已吃打卡入参。
- `data/`：P1-A 食物库种子数据。
- `nutrition.service.ts`：计划生成、打卡同步喂养记录、缓存清理等业务逻辑。
- `nutrition.controller.ts`：`/api/nutrition/solid-food/*` HTTP 接口。

## 核心逻辑

1. 读取宝宝档案并校验访问权限；预产期模式和未满 4 个月暂不生成计划。
2. 按自然周生成 7 天辅食计划，优先选择当前月龄可用、非高风险、无异常反应历史的食材。
3. 家长点击「标记已吃」后，事务内更新 `meal_plans`，并同步创建或更新一条 `feeding_records(type=solid)`。
4. 打卡后清理本周辅食计划缓存、当日喂养汇总缓存和首页缓存，保证成长页与首页刷新后数据一致。

## 接口说明

- `GET /api/nutrition/solid-food/weekly-plan`：获取本周辅食计划，不存在时自动生成。
- `POST /api/nutrition/solid-food/weekly-plan/generate`：重新生成本周未打卡的系统计划。
- `GET /api/nutrition/solid-food/foods`：查询食物库。
- `GET /api/nutrition/solid-food/tried-foods`：查询已尝试食物。
- `POST /api/nutrition/solid-food/plans/:id/eat`：标记已吃并写入喂养记录。
