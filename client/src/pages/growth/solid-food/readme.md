# 本周辅食计划页面

## 模块说明

本页面是成长模块 P1-A「辅食搭建器」的小程序端首屏，视觉参考用户提供的设计图，包含周历、今日计划、宝宝反应选择、建议卡片、排敏进度与食物库浮动入口。

## 目录结构

- `index.tsx`：页面容器，负责登录态判断、接口加载、打卡提交和抽屉状态。
- `index.module.scss`：页面视觉样式，尽量还原设计图中的奶油背景、白色计划卡与橙色食物库按钮。
- `components/PlanPhotoSheet.tsx`：互动照片半屏（选图、备注、上传/删除）。
- `components/SolidFoodPlanCard.tsx`：今日辅食计划卡与反应选择。
- `components/FoodLibraryDrawer.tsx`：食物库和已尝试食物抽屉。
- `sample-solid-food.ts`：游客态示例数据。

## 核心逻辑

1. 游客态读取本地示例数据，点击打卡或重新生成时弹登录引导。
2. 登录态调用 `nutrition` API 获取/生成本周计划。
3. 「标记已吃」提交宝宝反应后，由后端同步生成辅食喂养记录。
4. 食物库浮动按钮打开抽屉，展示当前月龄可尝试食物（已尝试仅显示轻角标）。
5. 点击排敏进度卡打开「排敏记录」半屏抽屉，按食物查看反应与尝试时间线。
6. 食物库支持「补录已尝试」：可补记最近 30 天内吃过的食物，同步排敏记录与喂养时间线。
7. 「拍照记录互动」可与打卡分开：每餐次单张，新拍覆盖；照片存 TOS，与头像同一套 CDN。

## 排敏记录（P1-a）

- 入口：计划页排敏进度卡（›）
- L1：`TrialRecordsDrawer` 按食物聚合，支持全部/无异常/有异常/已暂停筛选
- L2：`TrialDetailDrawer` 展示单次打卡时间线
- 接口：`GET /nutrition/solid-food/trial-records`、`GET .../trial-records/detail`

## 互动照片（P1-b）

- 入口：计划卡「拍照记录互动」；排敏 L2 时间线「补拍照片 ›」
- 展示：计划卡缩略图、排敏 L1 列表缩略图、L2 时间线大图、成长 Tab 喂养时间线缩略图
- 接口：
  - `POST /nutrition/solid-food/plans/:id/photo`（multipart `file` + 可选 `note`）
  - `DELETE /nutrition/solid-food/plans/:id/photo`
- 规则：绑定周历当前选中日的 plan；仅拍照不计入已尝试；已打卡 plan 的照片会同步到 `feeding_records.food_detail.photoUrl`
