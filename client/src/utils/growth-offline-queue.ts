import Taro from '@tarojs/taro'
import {
  createFeedingRecord,
  createGrowthRecord,
  createSleepRecord,
  type CreateFeedingRecordPayload,
  type CreateGrowthRecordPayload,
  type CreateSleepRecordPayload,
} from '../api/growth'

const STORAGE_GROWTH_OFFLINE_QUEUE = 'xiaozhou_growth_offline_queue_v1'

type QueueItem =
  | {
      id: string
      babyId: string
      kind: 'feeding'
      payload: CreateFeedingRecordPayload
      createdAt: string
    }
  | {
      id: string
      babyId: string
      kind: 'sleep'
      payload: CreateSleepRecordPayload
      createdAt: string
    }
  | {
      id: string
      babyId: string
      kind: 'growth'
      payload: CreateGrowthRecordPayload
      createdAt: string
    }

export type GrowthOfflineQueueKind = QueueItem['kind']

export function readGrowthOfflineQueue(): QueueItem[] {
  try {
    const raw = Taro.getStorageSync(STORAGE_GROWTH_OFFLINE_QUEUE) as string
    if (!raw) {
      return []
    }
    const parsed = JSON.parse(raw) as QueueItem[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function enqueueGrowthOfflineRecord(
  item: Omit<QueueItem, 'id' | 'createdAt'>,
): number {
  const queue = readGrowthOfflineQueue()
  queue.push({
    ...item,
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    createdAt: new Date().toISOString(),
  } as QueueItem)
  Taro.setStorageSync(STORAGE_GROWTH_OFFLINE_QUEUE, JSON.stringify(queue))
  return queue.length
}

export async function flushGrowthOfflineQueue(): Promise<{
  synced: number
  remaining: number
}> {
  const queue = readGrowthOfflineQueue()
  if (queue.length === 0) {
    return { synced: 0, remaining: 0 }
  }

  const remaining: QueueItem[] = []
  let synced = 0

  for (const item of queue) {
    try {
      if (item.kind === 'feeding') {
        await createFeedingRecord(item.babyId, item.payload)
      } else if (item.kind === 'sleep') {
        await createSleepRecord(item.babyId, item.payload)
      } else {
        await createGrowthRecord(item.babyId, item.payload)
      }
      synced += 1
    } catch {
      remaining.push(item)
    }
  }

  if (remaining.length > 0) {
    Taro.setStorageSync(
      STORAGE_GROWTH_OFFLINE_QUEUE,
      JSON.stringify(remaining),
    )
  } else {
    Taro.removeStorageSync(STORAGE_GROWTH_OFFLINE_QUEUE)
  }

  return { synced, remaining: remaining.length }
}
