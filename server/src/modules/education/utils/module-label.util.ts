/**
 * 早教能力模块展示映射。
 *
 * 后端统一输出中文名，前端只负责展示，避免多端文案不一致。
 */
import { GameModule } from '../enums/game-module.enum';

const MODULE_LABELS: Record<GameModule, string> = {
  [GameModule.GROSS_MOTOR]: '大运动',
  [GameModule.FINE_MOTOR]: '精细运动',
  [GameModule.COGNITIVE]: '感官认知',
  [GameModule.LANGUAGE]: '语言启蒙',
  [GameModule.SOCIAL_EMOTIONAL]: '社交',
};

export const ALL_GAME_MODULES: GameModule[] = [
  GameModule.GROSS_MOTOR,
  GameModule.FINE_MOTOR,
  GameModule.COGNITIVE,
  GameModule.LANGUAGE,
  GameModule.SOCIAL_EMOTIONAL,
];

export function getModuleLabel(module: GameModule): string {
  return MODULE_LABELS[module] ?? '亲子游戏';
}
