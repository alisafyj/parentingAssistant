/**
 * 预产期档案默认小名（与创建/编辑流程保持一致）。
 */
export const DEFAULT_DUE_BABY_NAME = '待产宝宝'

/** 是否为系统默认的待产小名（含待产宝宝2、待产宝宝3…） */
export function isDefaultDueBabyName(name: string | undefined | null): boolean {
  if (!name?.trim()) {
    return false
  }
  return /^待产宝宝\d*$/.test(name.trim())
}
