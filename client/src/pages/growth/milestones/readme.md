# 里程碑技能树页面

## 模块说明

`pages/growth/milestones` 是成长模块 P1-B 的技能树页面，用于展示宝宝五大能力里程碑并记录达成状态。页面与首页里程碑卡片共用后端定义库和 `baby_milestones` 达成记录。

## 目录结构

```text
milestones/
├── index.tsx                 # 页面容器与交互
├── index.module.scss         # 技能树视觉样式
├── index.config.ts           # 页面配置
├── sample-milestone-tree.ts  # 游客示例树
└── readme.md
```

## 核心逻辑

- 登录态：读取 `GET /api/growth/baby/:babyId/milestones/tree`，渲染五大能力分支。
- 点亮节点：调用 `POST /api/growth/baby/:babyId/milestones/:milestoneId/achieve`。
- 游客态：展示示例技能树，点击记录时弹登录引导。
- 预产期模式：后端返回 `mode=prenatal`，前端展示出生后开启记录的空态。

## 设计约束

- 节点文案只做成长记录与科普，不做发育迟缓诊断。
- 未来节点锁定，不允许提前点亮。
- 首页「已发生」与技能树点亮必须保持状态一致。
