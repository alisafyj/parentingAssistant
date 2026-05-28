/**
 * 喂养表单校验与提交载荷构建
 */
import type { CreateFeedingRecordPayload } from '../../../api/growth'
import type { FeedingFormState, FeedingModalMode } from '../types'
import { combineLocalDateTime, numberOrUndefined } from './date'

export type FeedingSubmitError = { ok: false; message: string }
export type FeedingSubmitOk = { ok: true; payload: CreateFeedingRecordPayload }

const FUTURE_TOLERANCE_MS = 60_000
const MIN_AMOUNT_ML = 1
const MAX_AMOUNT_ML = 2000

/** 解析表单为 API 载荷，失败时返回可读错误文案 */
export function buildFeedingSubmitResult(
  form: FeedingFormState,
  now = new Date(),
  mode: FeedingModalMode = 'now',
): FeedingSubmitOk | FeedingSubmitError {
  const startTime = combineLocalDateTime(form.date, form.time)
  const startMs = new Date(startTime).getTime()
  if (Number.isNaN(startMs)) {
    return { ok: false, message: '开始时间格式无效' }
  }
  if (startMs > now.getTime() + FUTURE_TOLERANCE_MS) {
    return { ok: false, message: '喂养时间不能晚于当前时间' }
  }

  const payload: CreateFeedingRecordPayload = {
    type: form.type,
    startTime,
    note: form.note.trim() || undefined,
  }

  if (form.type === 'breast') {
    if (form.breastMode === 'bottle') {
      payload.type = 'bottle_breast'
      const amount = numberOrUndefined(form.amount)
      if (amount === undefined || amount < MIN_AMOUNT_ML || amount > MAX_AMOUNT_ML) {
        return { ok: false, message: `请填写 ${MIN_AMOUNT_ML}–${MAX_AMOUNT_ML} ml 的奶量` }
      }
      payload.amount = amount
      return { ok: true, payload }
    }

    const endTime = combineLocalDateTime(
      mode === 'backfill' ? form.endDate : form.date,
      form.endTime,
    )
    const endMs = new Date(endTime).getTime()
    if (Number.isNaN(endMs)) {
      return { ok: false, message: '结束时间格式无效' }
    }
    if (endMs <= startMs) {
      return { ok: false, message: '亲喂结束时间必须晚于开始时间' }
    }
    if (endMs > now.getTime() + FUTURE_TOLERANCE_MS) {
      return { ok: false, message: '结束时间不能晚于当前时间' }
    }
    payload.endTime = endTime
    return { ok: true, payload }
  }

  if (form.type === 'formula') {
    const amount = numberOrUndefined(form.amount)
    if (amount === undefined || amount < MIN_AMOUNT_ML || amount > MAX_AMOUNT_ML) {
      return { ok: false, message: `请填写 ${MIN_AMOUNT_ML}–${MAX_AMOUNT_ML} ml 的实际喝入量` }
    }
    payload.amount = amount
    return { ok: true, payload }
  }

  if (form.type === 'solid') {
    const spoons = numberOrUndefined(form.spoons)
    const grams = numberOrUndefined(form.grams)
    const foodName = form.foodName.trim()
    if (!foodName) {
      return { ok: false, message: '请选择或填写食物名称' }
    }
    if (spoons === undefined && grams === undefined) {
      return { ok: false, message: '请至少填写勺数或克数' }
    }
    payload.foodDetail = {
      foodName,
      foodItemId: form.foodItemId ?? undefined,
      mealPlanId: form.mealPlanId ?? undefined,
      spoons,
      grams,
    }
    return { ok: true, payload }
  }

  return { ok: true, payload }
}
