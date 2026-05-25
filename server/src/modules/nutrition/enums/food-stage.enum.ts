/**
 * 辅食食材阶段。
 *
 * 与宝宝月龄匹配，用于从细腻泥糊逐步过渡到手指食物。
 */
export enum FoodStage {
  /** 初尝泥糊，细腻单一食材 */
  PUREE = 'puree',
  /** 软烂小颗粒，训练吞咽与咀嚼 */
  SOFT_LUMPY = 'soft_lumpy',
  /** 手指食物，强调抓握与自主进食 */
  FINGER_FOOD = 'finger_food',
}
