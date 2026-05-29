/**
 * 预产期模式：待产包与孕期周内容 API。
 */
import { get, patch } from '../utils/request'

export interface HospitalBagItemView {
  code: string
  category: string
  title: string
  description: string
  recommendedStartWeek: number
  required: boolean
  sourceName: string
  sortOrder: number
  checked: boolean
  checkedAt: string | null
  note: string | null
}

export interface HospitalBagView {
  babyId: string
  categories: Array<{ key: string; label: string }>
  items: HospitalBagItemView[]
  summary: {
    total: number
    checked: number
    progressText: string
  }
}

export function getHospitalBag(babyId?: string): Promise<HospitalBagView> {
  return get<HospitalBagView>('/prenatal/hospital-bag', { babyId })
}

export function patchHospitalBagItem(
  itemCode: string,
  payload: { babyId: string; checked: boolean; note?: string },
): Promise<HospitalBagItemView> {
  return patch<HospitalBagItemView>(
    `/prenatal/hospital-bag/${itemCode}`,
    payload,
  )
}
