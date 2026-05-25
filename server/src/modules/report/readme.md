# report 模块

## 说明

聚合喂养/睡眠/生长/里程碑/早教数据生成周报；Bull 队列 `report-weekly` 每周一 06:00 批量生成。

## 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/report/baby/:babyId/weekly/latest` | 最新周报摘要 |
| GET | `/api/report/baby/:babyId/reports` | 历史列表 |
| GET | `/api/report/baby/:babyId/reports/:reportId` | 报告详情 |

## 表

- `report_records`

## 依赖

- `BabyDataAggregationService` 同时被 export 模块复用
