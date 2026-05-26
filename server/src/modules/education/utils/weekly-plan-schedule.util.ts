/**
 * 早教本周计划排期纯函数。
 *
 * P0 已确认按「今天 / 本周其余 / 周末」展示，服务端仍按周一至周五生成 5 个模块计划。
 */
import { GameModule } from '../enums/game-module.enum';
import { ALL_GAME_MODULES } from './module-label.util';

export interface WeekDaySlot {
  /** 0=周日 … 6=周六，与 Date.getDay 一致 */
  weekday: number;
  /** YYYY-MM-DD */
  ymd: string;
  module: GameModule;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toYmd(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(
    date.getDate(),
  )}`;
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** 返回当前自然周周一 0 点。 */
export function startOfWeekMonday(ref: Date = new Date()): Date {
  const date = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const weekday = date.getDay();
  const diff = weekday === 0 ? -6 : 1 - weekday;
  date.setDate(date.getDate() + diff);
  return date;
}

export function buildWeekdaySlots(
  weekStartMonday: Date,
  moduleOrder: GameModule[] = ALL_GAME_MODULES,
): WeekDaySlot[] {
  return [0, 1, 2, 3, 4].map((offset, index) => {
    const date = addDays(weekStartMonday, offset);
    return {
      weekday: date.getDay(),
      ymd: toYmd(date),
      module: moduleOrder[index] ?? moduleOrder[0],
    };
  });
}

/** 周末（周六、周日）亲子游戏槽位 */
export function buildWeekendSlots(weekStartMonday: Date): WeekDaySlot[] {
  const weekendModules: GameModule[] = [
    GameModule.SOCIAL_EMOTIONAL,
    GameModule.LANGUAGE,
  ];
  return [5, 6].map((offset, index) => {
    const date = addDays(weekStartMonday, offset);
    return {
      weekday: date.getDay(),
      ymd: toYmd(date),
      module: weekendModules[index] ?? GameModule.SOCIAL_EMOTIONAL,
    };
  });
}

/** 本周一至周日全部排期槽位 */
export function buildWeeklyPlanSlots(weekStartMonday: Date): WeekDaySlot[] {
  return [
    ...buildWeekdaySlots(weekStartMonday),
    ...buildWeekendSlots(weekStartMonday),
  ];
}

export function secondsUntilWeekEnd(ref: Date = new Date()): number {
  const nextMonday = addDays(startOfWeekMonday(ref), 7);
  const seconds = Math.floor((nextMonday.getTime() - ref.getTime()) / 1000);
  return Math.max(60, seconds);
}
