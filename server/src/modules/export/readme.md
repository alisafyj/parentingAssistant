# export 模块

## 说明

异步导出成长汇总数据为 JSON/CSV，文件写入 `EXPORT_STORAGE_DIR`（默认 `storage/exports`）。

## 接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/export/baby/:babyId/jobs` | 创建任务 |
| GET | `/api/export/jobs/:jobId` | 查询状态 |
| GET | `/api/export/jobs/:jobId/download` | 下载文件 |

## 表

- `export_jobs`

## 环境变量

- `EXPORT_STORAGE_DIR`
