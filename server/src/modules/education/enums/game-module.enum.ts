/**
 * 早教游戏 / 计划所属模块
 *
 * 来源：mermaid `早教本周计划生成与进度更新.mermaid`
 *      「按 5 个模块各取 1 个游戏」对应的能力维度。
 *
 * 同时复用于 {@link Plan.module} 与 {@link Game.module}，
 * 保证生成本周计划时按模块拉取游戏的逻辑一致。
 */
export enum GameModule {
  /** 大运动：抬头、翻身、爬行、站立、走路等 */
  GROSS_MOTOR = 'gross_motor',
  /** 精细动作：抓握、捏取、对指等 */
  FINE_MOTOR = 'fine_motor',
  /** 语言能力：发音、词汇、理解 */
  LANGUAGE = 'language',
  /** 认知能力：因果、物体恒存、模仿 */
  COGNITIVE = 'cognitive',
  /** 社交情感：眼神、回应、依恋、安抚 */
  SOCIAL_EMOTIONAL = 'social_emotional',
}
