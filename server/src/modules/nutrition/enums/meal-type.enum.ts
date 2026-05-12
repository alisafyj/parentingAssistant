/**
 * 辅食 / 餐次类型
 *
 * 用于 MEAL_PLAN 表，描述某条计划属于哪一餐。
 */
export enum MealType {
  /** 早餐 */
  BREAKFAST = 'breakfast',
  /** 上午加餐 */
  MORNING_SNACK = 'morning_snack',
  /** 午餐 */
  LUNCH = 'lunch',
  /** 下午加餐 */
  AFTERNOON_SNACK = 'afternoon_snack',
  /** 晚餐 */
  DINNER = 'dinner',
  /** 夜奶 / 其它 */
  OTHER = 'other',
}
