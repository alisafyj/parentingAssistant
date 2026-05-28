/**
 * 游客模式成长页示例数据
 */
import type { GrowthDashboard } from '../../../api/growth'
import { toYmd } from './date'

export function createGuestGrowthDashboard(now = new Date()): GrowthDashboard {
  const today = toYmd(now)
  const birth = new Date(now)
  birth.setDate(birth.getDate() - 73)
  const birthDate = toYmd(birth)
  return {
    baby: {
      id: 'guest-baby',
      name: '小汤圆',
      gender: 'female',
      birthDate,
      weekNumber: 14,
      dayInWeek: 3,
      daysSinceBirth: 73,
      ageLabel: '3个月第2周',
    },
    feeding: {
      date: today,
      totalCount: 5,
      totalAmountMl: 580,
      breastCount: 2,
      bottleBreastAmountMl: 60,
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
        percentiles: {
          weightKg: 62,
          heightCm: 58,
          headCircumCm: 55,
        },
      },
      charts: {
        weightKg: {
          unit: 'kg',
          points: [
            { date: '2026-03-25', value: 3.6, percentile: 48 },
            { date: '2026-04-08', value: 4.3, percentile: 52 },
            { date: '2026-04-22', value: 5.1, percentile: 55 },
            { date: '2026-05-06', value: 5.8, percentile: 58 },
            { date: today, value: 6.5, percentile: 62 },
          ],
          referenceLines: [
            {
              label: 'P3',
              points: [
                { month: 1, value: 3.4 },
                { month: 2, value: 4.2 },
                { month: 3, value: 4.9 },
                { month: 4, value: 5.4 },
              ],
            },
            {
              label: 'P50',
              points: [
                { month: 1, value: 4.2 },
                { month: 2, value: 5.1 },
                { month: 3, value: 5.8 },
                { month: 4, value: 6.4 },
              ],
            },
            {
              label: 'P97',
              points: [
                { month: 1, value: 5.1 },
                { month: 2, value: 6.2 },
                { month: 3, value: 7.1 },
                { month: 4, value: 7.8 },
              ],
            },
          ],
        },
        heightCm: {
          unit: 'cm',
          points: [
            { date: '2026-03-25', value: 50, percentile: 45 },
            { date: '2026-04-08', value: 53, percentile: 48 },
            { date: '2026-04-22', value: 56.5, percentile: 52 },
            { date: '2026-05-06', value: 59.5, percentile: 55 },
            { date: today, value: 62, percentile: 58 },
          ],
          referenceLines: [
            {
              label: 'P3',
              points: [
                { month: 1, value: 51.5 },
                { month: 2, value: 55.5 },
                { month: 3, value: 58.5 },
                { month: 4, value: 61.0 },
              ],
            },
            {
              label: 'P50',
              points: [
                { month: 1, value: 53.7 },
                { month: 2, value: 57.5 },
                { month: 3, value: 60.0 },
                { month: 4, value: 62.5 },
              ],
            },
            {
              label: 'P97',
              points: [
                { month: 1, value: 56.0 },
                { month: 2, value: 59.8 },
                { month: 3, value: 62.2 },
                { month: 4, value: 64.5 },
              ],
            },
          ],
        },
        headCircumCm: {
          unit: 'cm',
          points: [
            { date: '2026-03-25', value: 36.5, percentile: 42 },
            { date: '2026-04-08', value: 37.5, percentile: 45 },
            { date: '2026-04-22', value: 38.5, percentile: 48 },
            { date: '2026-05-06', value: 39.5, percentile: 51 },
            { date: today, value: 40.5, percentile: 55 },
          ],
          referenceLines: [
            {
              label: 'P3',
              points: [
                { month: 1, value: 35.5 },
                { month: 2, value: 37.0 },
                { month: 3, value: 38.2 },
                { month: 4, value: 39.2 },
              ],
            },
            {
              label: 'P50',
              points: [
                { month: 1, value: 36.5 },
                { month: 2, value: 37.8 },
                { month: 3, value: 39.0 },
                { month: 4, value: 40.0 },
              ],
            },
            {
              label: 'P97',
              points: [
                { month: 1, value: 37.8 },
                { month: 2, value: 39.0 },
                { month: 3, value: 40.2 },
                { month: 4, value: 41.2 },
              ],
            },
          ],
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
