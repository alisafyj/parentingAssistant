/**
 * 预产期模式首页 dashboard 组装。
 */
import { Baby } from '../baby/entities/baby.entity';
import {
  buildDueAgeLabel,
  computeDueDateStatus,
  type DueDateStatus,
} from '../../common/utils/due-date.util';
import type { DueDashboardPrenatalBundle } from '../prenatal/prenatal.service';
import { pickDueQuote } from './home.static-content';

export interface DueWeekNavItem {
  pregnancyWeek: number;
  label: string;
  selected: boolean;
  locked: boolean;
}

export interface DueTodayAction {
  id: string;
  type: 'hospital_bag' | 'birth_transition' | 'prenatal_tip' | 'overdue_reminder';
  icon: string;
  text: string;
  actionText: string;
}

export interface BirthTransitionCard {
  title: string;
  content: string;
  actionText: string;
}

export interface HomeDueDashboardView {
  mode: 'due';
  baby: {
    id: string;
    name: string;
    gender: Baby['gender'];
    expectedDate: string;
    daysUntilDue: number;
    overdueDays: number;
    pregnancyWeek: number | null;
    pregnancyDayInWeek: number | null;
    ageLabel: string;
    isOverdueWarning: boolean;
  };
  dueNav: DueWeekNavItem[];
  prenatalCards: DueDashboardPrenatalBundle['prenatalCards'];
  prenatalEduSummary: DueDashboardPrenatalBundle['prenatalEduSummary'];
  todayActions: DueTodayAction[];
  birthTransition?: BirthTransitionCard;
  hospitalBagSummary: DueDashboardPrenatalBundle['hospitalBagSummary'];
  quote: {
    text: string;
    remainingRefreshCount: number;
  };
}

export function buildDueWeekNav(
  selectedWeek: number,
  currentWeek: number | null,
): DueWeekNavItem[] {
  const center = selectedWeek;
  const start = Math.max(1, center - 2);
  const end = Math.min(40, Math.max(center + 2, start + 4));
  const items: DueWeekNavItem[] = [];

  for (let week = start; week <= end; week += 1) {
    const locked =
      currentWeek !== null ? week > currentWeek + 4 : week > selectedWeek + 4;
    items.push({
      pregnancyWeek: week,
      label: `孕${week}周`,
      selected: week === selectedWeek,
      locked,
    });
  }

  return items;
}

export function buildDueTodayActions(
  status: DueDateStatus,
  bagSummary: DueDashboardPrenatalBundle['hospitalBagSummary'],
): DueTodayAction[] {
  const actions: DueTodayAction[] = [];

  if (status.isOverdueWarning) {
    actions.push({
      id: 'overdue-reminder',
      type: 'overdue_reminder',
      icon: 'alert',
      text: '已超过预产期 7 天，建议联系产检医生确认情况',
      actionText: '了解说明',
    });
  } else if (status.isOverdue) {
    actions.push({
      id: 'overdue-soft',
      type: 'overdue_reminder',
      icon: 'calendar',
      text: `已超过预产期 ${status.overdueDays} 天，留意身体变化并及时沟通产检医生`,
      actionText: '查看提示',
    });
  }

  if (status.isDueToday || status.daysUntilDue <= 7) {
    actions.push({
      id: 'birth-transition',
      type: 'birth_transition',
      icon: 'baby',
      text: status.isDueToday
        ? '今天是预产期，宝宝出生后可在档案中填写出生日期'
        : '临近预产期，可提前了解宝宝出生后的档案切换方式',
      actionText: '宝宝已出生',
    });
  }

  actions.push({
    id: 'hospital-bag',
    type: 'hospital_bag',
    icon: 'bag',
    text: `待产包进度：${bagSummary.progressText}`,
    actionText: '管理待产包',
  });

  actions.push({
    id: 'prenatal-tip',
    type: 'prenatal_tip',
    icon: 'heart',
    text: '下方卡片为本周科普参考，不能替代医生诊断',
    actionText: '我知道了',
  });

  return actions;
}

export function buildBirthTransitionCard(
  status: DueDateStatus,
): BirthTransitionCard | undefined {
  if (!status.isDueToday && status.daysUntilDue > 14) {
    return undefined;
  }

  return {
    title: status.isDueToday ? '预产期到了' : '临近预产期',
    content: status.isDueToday
      ? '若宝宝已出生，请在「我的 - 宝宝档案」填写出生日期，即可开启出生后周龄内容与记录功能。'
      : '可在宝宝出生后填写出生日期，系统会保留原预产期作为历史信息。',
    actionText: '去填写出生日期',
  };
}

export function assembleDueHomeDashboard(
  baby: Baby,
  selectedPregnancyWeek: number,
  prenatalBundle: DueDashboardPrenatalBundle,
): HomeDueDashboardView {
  const status = computeDueDateStatus(baby.expectedDate!);
  const currentWeek = status.pregnancyWeek ?? selectedPregnancyWeek;
  const weekForContent = Math.min(40, Math.max(1, selectedPregnancyWeek));

  return {
    mode: 'due',
    baby: {
      id: baby.id,
      name: baby.name,
      gender: baby.gender,
      expectedDate: baby.expectedDate!,
      daysUntilDue: status.daysUntilDue,
      overdueDays: status.overdueDays,
      pregnancyWeek: status.pregnancyWeek,
      pregnancyDayInWeek: status.pregnancyDayInWeek,
      ageLabel: buildDueAgeLabel(status),
      isOverdueWarning: status.isOverdueWarning,
    },
    dueNav: buildDueWeekNav(weekForContent, status.pregnancyWeek),
    prenatalCards: prenatalBundle.prenatalCards,
    prenatalEduSummary: prenatalBundle.prenatalEduSummary,
    todayActions: buildDueTodayActions(status, prenatalBundle.hospitalBagSummary),
    birthTransition: buildBirthTransitionCard(status),
    hospitalBagSummary: prenatalBundle.hospitalBagSummary,
    quote: {
      text: pickDueQuote(weekForContent + status.daysUntilDue),
      remainingRefreshCount: 3,
    },
  };
}
