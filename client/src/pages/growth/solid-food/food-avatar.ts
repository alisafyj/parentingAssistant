/**
 * 辅食食材头像：按名称匹配 emoji 与配色，供食物库与计划页复用。
 */
import type { FoodCategory, MealPlanItemView } from '../../../api/nutrition'

export interface FoodAvatarMeta {
  emoji: string
  bg: string
  tone: string
}

interface FoodKeywordRule extends FoodAvatarMeta {
  keywords: string[]
}

/** 精确名称映射（含常见别名） */
const EXACT_FOOD_AVATAR: Record<string, FoodAvatarMeta> = {
  强化铁米粉: { emoji: '🥣', bg: '#fff6df', tone: '#b8862f' },
  高铁米粉: { emoji: '🥣', bg: '#fff6df', tone: '#b8862f' },
  婴儿米粉: { emoji: '🥣', bg: '#fff6df', tone: '#b8862f' },
  南瓜泥: { emoji: '🎃', bg: '#fff3e8', tone: '#d4842a' },
  胡萝卜泥: { emoji: '🥕', bg: '#fff4ea', tone: '#e07a3a' },
  苹果泥: { emoji: '🍎', bg: '#fff1ec', tone: '#e06a52' },
  香蕉泥: { emoji: '🍌', bg: '#fff9e8', tone: '#c9a028' },
  土豆泥: { emoji: '🥔', bg: '#f8f2ea', tone: '#a8845c' },
  西兰花泥: { emoji: '🥦', bg: '#eefbf1', tone: '#4f9a62' },
  鸡肉泥: { emoji: '🍗', bg: '#fff4ea', tone: '#c97a3d' },
  蛋黄泥: { emoji: '🥚', bg: '#fff8ec', tone: '#d4a84a' },
  软烂面条: { emoji: '🍜', bg: '#fff6df', tone: '#b8862f' },
  牛油果泥: { emoji: '🥑', bg: '#eefbf1', tone: '#5a9a62' },
  豆腐碎: { emoji: '🫘', bg: '#f5f0ea', tone: '#9a8264' },
}

/** 关键词兜底：新食材未录入种子时仍能展示合理头像 */
const KEYWORD_FOOD_RULES: FoodKeywordRule[] = [
  { keywords: ['米粉', '米糊', '燕麦', '面条', '馒头', '粥'], emoji: '🥣', bg: '#fff6df', tone: '#b8862f' },
  { keywords: ['南瓜'], emoji: '🎃', bg: '#fff3e8', tone: '#d4842a' },
  { keywords: ['胡萝卜'], emoji: '🥕', bg: '#fff4ea', tone: '#e07a3a' },
  { keywords: ['苹果'], emoji: '🍎', bg: '#fff1ec', tone: '#e06a52' },
  { keywords: ['香蕉'], emoji: '🍌', bg: '#fff9e8', tone: '#c9a028' },
  { keywords: ['土豆', '马铃薯'], emoji: '🥔', bg: '#f8f2ea', tone: '#a8845c' },
  { keywords: ['西兰花', '花菜', '菠菜', '青菜', '蔬菜', '豌豆', '玉米'], emoji: '🥬', bg: '#eefbf1', tone: '#4f9a62' },
  { keywords: ['鸡肉', '鸡胸', '牛肉', '猪肉', '鱼', '虾', '肉'], emoji: '🍗', bg: '#fff4ea', tone: '#c97a3d' },
  { keywords: ['蛋黄', '鸡蛋', '蛋'], emoji: '🥚', bg: '#fff8ec', tone: '#d4a84a' },
  { keywords: ['牛油果', '鳄梨'], emoji: '🥑', bg: '#eefbf1', tone: '#5a9a62' },
  { keywords: ['豆腐', '豆'], emoji: '🫘', bg: '#f5f0ea', tone: '#9a8264' },
  { keywords: ['酸奶', '奶酪', '奶'], emoji: '🥛', bg: '#eef5ff', tone: '#5b8fd8' },
  { keywords: ['梨', '桃', '莓', '果'], emoji: '🍎', bg: '#fff1ec', tone: '#e06a52' },
]

const CATEGORY_FALLBACK: Record<FoodCategory, FoodAvatarMeta> = {
  grain: { emoji: '🌾', bg: '#fff6df', tone: '#b8862f' },
  vegetable: { emoji: '🥬', bg: '#eefbf1', tone: '#4f9a62' },
  fruit: { emoji: '🍎', bg: '#fff1ec', tone: '#e06a52' },
  protein: { emoji: '🍗', bg: '#fff4ea', tone: '#c97a3d' },
  dairy: { emoji: '🥛', bg: '#eef5ff', tone: '#5b8fd8' },
}

const DEFAULT_AVATAR: FoodAvatarMeta = {
  emoji: '🍼',
  bg: '#fff8ec',
  tone: '#d4842a',
}

/** 规范化食材名，去掉「泥/碎/糊」等后缀便于匹配 */
function normalizeFoodName(name: string): string {
  return name.trim().replace(/\s+/g, '')
}

/** 根据食材名称获取头像元数据 */
export function getFoodAvatarMeta(
  name: string,
  category?: FoodCategory | null,
): FoodAvatarMeta {
  const normalized = normalizeFoodName(name)
  if (!normalized) {
    return category ? CATEGORY_FALLBACK[category] : DEFAULT_AVATAR
  }

  const exact = EXACT_FOOD_AVATAR[normalized]
  if (exact) {
    return exact
  }

  for (const rule of KEYWORD_FOOD_RULES) {
    if (rule.keywords.some((keyword) => normalized.includes(keyword))) {
      return {
        emoji: rule.emoji,
        bg: rule.bg,
        tone: rule.tone,
      }
    }
  }

  if (category) {
    return CATEGORY_FALLBACK[category]
  }

  return DEFAULT_AVATAR
}

/** 从计划项提取待展示的食材名称列表 */
export function extractFoodNames(plan: MealPlanItemView | null): string[] {
  if (!plan) {
    return []
  }

  const fromIngredients = plan.ingredients
    .map((item) => (typeof item.name === 'string' ? item.name.trim() : ''))
    .filter(Boolean)

  if (fromIngredients.length) {
    return fromIngredients
  }

  if (plan.foodName.includes('+')) {
    return plan.foodName
      .split('+')
      .map((item) => item.trim())
      .filter(Boolean)
  }

  return plan.foodName ? [plan.foodName.trim()] : []
}

/** 按日期索引本周计划，便于日历展示 */
export function buildPlanByDate(
  plans: MealPlanItemView[],
): Map<string, MealPlanItemView> {
  return new Map(plans.map((plan) => [plan.planDate, plan]))
}
