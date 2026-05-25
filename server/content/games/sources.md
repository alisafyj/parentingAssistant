# 游戏库 Phase 1 资料来源说明

Phase 1 共 50 条游戏（`games.0-12m.phase1.json`），文案基于以下公开权威资料改写，不直接复制原文：

- [AAP HealthyChildren](https://www.healthychildren.org/)：趴卧、亲子互动、安全照护
- [CDC Learn the Signs. Act Early.](https://www.cdc.gov/act-early/)：发育里程碑与观察点
- [NHS Start for Life](https://www.nhs.uk/start-for-life/)：婴儿活动与日常照护
- 国家卫健委 / 妇幼保健公开科普资料：中文表述口径

导入规则：

- 仅 `reviewStatus=approved` 且 `status=published` 的内容对 C 端可见
- 媒体 URL 可先占位，后续通过 `media-manifest.json` 批量替换 CDN 地址
