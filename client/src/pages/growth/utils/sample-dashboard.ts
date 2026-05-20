/**
 * 游客模式成长页示例数据
 */
import type { GrowthDashboard } from '../../../api/growth'
import { toYmd } from './date'

export function createGuestGrowthDashboard(now = new Date()): GrowthDashboard {
  const today = toYmd(now)
  return {
    baby: {
      id: 'guest-baby',
      name: '小汤圆',
      gender: 'female',
      weekNumber: 14,
      dayInWeek: 3,
      daysSinceBirth: 73,
      ageLabel: '3个月第2周',
    },
    feeding: {
      date: today,
      totalCount: 5,
      totalAmountMl: 580,
      breastCount: 3,
      formulaCount: 2,
      solidCount: 1,
      solidSummary: '米粉糊 3勺',
      records: [
        {
          id: 'guest-feed-1',
          type: 'formula',
          startTime: new Date().toISOString(),
          endTime: null,
          amount: 120,
          foodDetail: null,
          note: null,
          displayTime: '10:30',
          displayText: '配方奶 120ml',
        },
        {
          id: 'guest-feed-2',
          type: 'breast',
          startTime: new Date().toISOString(),
          endTime: null,
          amount: null,
          foodDetail: null,
          note: null,
          displayTime: '08:15',
          displayText: '母乳 15分钟',
        },
      ],
    },
    sleep: {
      date: today,
      totalMinutes: 750,
      nightMinutes: 540,
      napCount: 2,
      napMinutes: 210,
      records: [
        {
          id: 'guest-sleep-1',
          startTime: new Date().toISOString(),
          endTime: null,
          durationMin: 90,
          quality: 'good',
          note: null,
          displayTime: '14:00 - 15:30',
          displayText: '小睡 1.5h',
        },
        {
          id: 'guest-sleep-2',
          startTime: new Date().toISOString(),
          endTime: null,
          durationMin: 600,
          quality: 'good',
          note: null,
          displayTime: '21:00 - 07:00',
          displayText: '夜间睡眠 10h',
        },
      ],
    },
    growth: {
      latest: {
        weightKg: 6.5,
        heightCm: 62,
        headCircumCm: 40.5,
        recordDate: today,
      },
      charts: {
        weightKg: {
          unit: 'kg',
          points: [
            { date: '2026-03-25', value: 3.6 },
            { date: '2026-04-08', value: 4.3 },
            { date: '2026-04-22', value: 5.1 },
            { date: '2026-05-06', value: 5.8 },
            { date: today, value: 6.5 },
          ],
          referenceLines: [
            { label: 'P15', points: [{ month: 0, value: 2.8 }, { month: 6, value: 6 }] },
            { label: 'P50', points: [{ month: 0, value: 3.4 }, { month: 6, value: 7.2 }] },
            { label: 'P85', points: [{ month: 0, value: 4 }, { month: 6, value: 8.6 }] },
          ],
        },
        heightCm: {
          unit: 'cm',
          points: [
            { date: '2026-03-25', value: 50 },
            { date: '2026-04-08', value: 53 },
            { date: '2026-04-22', value: 56.5 },
            { date: '2026-05-06', value: 59.5 },
            { date: today, value: 62 },
          ],
          referenceLines: [],
        },
        headCircumCm: {
          unit: 'cm',
          points: [
            { date: '2026-03-25', value: 36.5 },
            { date: '2026-04-08', value: 37.5 },
            { date: '2026-04-22', value: 38.5 },
            { date: '2026-05-06', value: 39.5 },
            { date: today, value: 40.5 },
          ],
          referenceLines: [],
        },
      },
      history: [
        {
          id: 'guest-growth-1',
          recordDate: today,
          weightKg: 6.5,
          heightCm: 62,
          headCircumCm: 40.5,
          note: null,
          createdAt: new Date().toISOString(),
        },
        {
          id: 'guest-growth-2',
          recordDate: '2026-05-06',
          weightKg: 5.8,
          heightCm: 59.5,
          headCircumCm: 39.5,
          note: null,
          createdAt: new Date().toISOString(),
        },
      ],
    },
  }
}
