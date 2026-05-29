/**
 * 判断宝宝是否已有出生后业务记录（用于禁止「已出生 → 预产期」回退）。
 */
import { DataSource } from 'typeorm';

const BORN_RECORD_TABLES = [
  'feeding_records',
  'sleep_records',
  'growth_records',
  'plans',
  'game_logs',
  'baby_milestones',
  'report_records',
] as const;

export interface BornRecordCheckResult {
  hasRecords: boolean;
  types: string[];
}

export async function findBornActivityRecordTypes(
  dataSource: DataSource,
  babyId: string,
): Promise<BornRecordCheckResult> {
  const types: string[] = [];

  for (const table of BORN_RECORD_TABLES) {
    const rows: Array<{ exists: number }> = await dataSource.query(
      `SELECT 1 AS exists FROM ${table} WHERE baby_id = $1 LIMIT 1`,
      [babyId],
    );
    if (rows.length > 0) {
      types.push(table);
    }
  }

  const mealRows: Array<{ exists: number }> = await dataSource.query(
    `SELECT 1 AS exists FROM meal_plans WHERE baby_id = $1 LIMIT 1`,
    [babyId],
  ).catch(() => []);
  if (mealRows.length > 0) {
    types.push('meal_plans');
  }

  return {
    hasRecords: types.length > 0,
    types,
  };
}
