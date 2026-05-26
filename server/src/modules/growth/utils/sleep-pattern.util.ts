/**
 * 睡眠规律：周视图聚合
 */
import { SleepRecord } from '../../sleep/entities/sleep-record.entity';

export interface SleepHeatmapCell {
  weekday: number;
  hour: number;
  minutes: number;
}

export interface SleepPatternDaySummary {
  date: string;
  weekday: number;
  weekdayLabel: string;
  totalMinutes: number;
}

export interface SleepWhoRecommendation {
  minHours: number;
  maxHours: number;
  label: string;
}

const WEEKDAY_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

export function resolveSleepWhoRecommendation(weekNumber: number): SleepWhoRecommendation {
  if (weekNumber < 13) {
    return {
      minHours: 14,
      maxHours: 17,
      label: '0-3 月龄推荐 14-17 小时/天',
    };
  }
  if (weekNumber < 52) {
    return {
      minHours: 12,
      maxHours: 16,
      label: '4-11 月龄推荐 12-16 小时/天',
    };
  }
  return {
    minHours: 11,
    maxHours: 14,
    label: '1-2 岁推荐 11-14 小时/天',
  };
}

function overlapMinutes(
  record: SleepRecord,
  rangeStart: Date,
  rangeEnd: Date,
): number {
  const recordEnd = record.endTime ?? new Date();
  const start = Math.max(record.startTime.getTime(), rangeStart.getTime());
  const end = Math.min(recordEnd.getTime(), rangeEnd.getTime());
  return Math.max(0, Math.round((end - start) / 60_000));
}

export function buildSleepPatternView(input: {
  records: SleepRecord[];
  weekStart: Date;
  weekNumber: number;
}): {
  weekStart: string;
  weekEnd: string;
  weekdayLabels: string[];
  heatmap: SleepHeatmapCell[];
  dailyTotals: SleepPatternDaySummary[];
  weeklyAverageMinutes: number;
  whoRecommendation: SleepWhoRecommendation;
  insights: string[];
} {
  const weekStart = startOfDay(input.weekStart);
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index));
  const weekEnd = days[6];
  const heatmap: SleepHeatmapCell[] = [];
  const dailyTotals: SleepPatternDaySummary[] = days.map((day, weekday) => {
    const dayStart = day;
    const dayEnd = addDays(day, 1);
    let totalMinutes = 0;
    for (let hour = 0; hour < 24; hour += 1) {
      const hourStart = addHours(day, hour);
      const hourEnd = addHours(day, hour + 1);
      let minutes = 0;
      input.records.forEach((record) => {
        minutes += overlapMinutes(record, hourStart, hourEnd);
      });
      totalMinutes += minutes;
      heatmap.push({ weekday, hour, minutes });
    }
    return {
      date: formatYmd(day),
      weekday,
      weekdayLabel: WEEKDAY_LABELS[weekday],
      totalMinutes,
    };
  });

  const weeklyAverageMinutes = Math.round(
    dailyTotals.reduce((sum, item) => sum + item.totalMinutes, 0) / 7,
  );
  const whoRecommendation = resolveSleepWhoRecommendation(input.weekNumber);
  const insights = buildSleepInsights(dailyTotals, weeklyAverageMinutes, whoRecommendation);

  return {
    weekStart: formatYmd(weekStart),
    weekEnd: formatYmd(weekEnd),
    weekdayLabels: WEEKDAY_LABELS,
    heatmap,
    dailyTotals,
    weeklyAverageMinutes,
    whoRecommendation,
    insights,
  };
}

function buildSleepInsights(
  dailyTotals: SleepPatternDaySummary[],
  weeklyAverageMinutes: number,
  who: SleepWhoRecommendation,
): string[] {
  const insights: string[] = [];
  const avgHours = weeklyAverageMinutes / 60;
  const min = who.minHours;
  const max = who.maxHours;

  if (avgHours < min) {
    insights.push(`本周日均 ${avgHours.toFixed(1)} 小时，低于 ${who.label}。`);
  } else if (avgHours > max) {
    insights.push(`本周日均 ${avgHours.toFixed(1)} 小时，高于常见推荐区间。`);
  } else {
    insights.push(`本周日均 ${avgHours.toFixed(1)} 小时，落在推荐区间内。`);
  }

  const nightHeavyDays = dailyTotals.filter((day) => day.totalMinutes >= 600).length;
  if (nightHeavyDays >= 4) {
    insights.push('多数日期总睡眠较充足，可继续观察入睡规律。');
  }

  const maxDay = [...dailyTotals].sort((a, b) => b.totalMinutes - a.totalMinutes)[0];
  const minDay = [...dailyTotals].sort((a, b) => a.totalMinutes - b.totalMinutes)[0];
  if (maxDay && minDay && maxDay.totalMinutes - minDay.totalMinutes >= 180) {
    insights.push(
      `${maxDay.weekdayLabel} 睡眠最多，${minDay.weekdayLabel} 相对较少，波动属常见现象。`,
    );
  }

  return insights.slice(0, 3);
}

function startOfDay(date: Date): Date {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function addHours(date: Date, hours: number): Date {
  const next = new Date(date);
  next.setHours(next.getHours() + hours);
  return next;
}

function formatYmd(date: Date): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function resolveWeekStart(date: Date): Date {
  const day = startOfDay(date);
  const weekday = day.getDay();
  const diff = weekday === 0 ? -6 : 1 - weekday;
  return addDays(day, diff);
}
