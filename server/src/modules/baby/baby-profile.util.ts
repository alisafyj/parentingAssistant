/**
 * 宝宝档案模式判定与列表视图扩展字段。
 */
import { Baby } from './entities/baby.entity';
import { BabyProfileMode } from './enums/baby-profile-mode.enum';
import {
  buildDueAgeLabel,
  computeDueDateStatus,
} from '../../common/utils/due-date.util';
export function resolveBabyProfileMode(baby: Pick<Baby, 'birthDate' | 'expectedDate'>): BabyProfileMode {
  if (baby.birthDate) {
    return BabyProfileMode.BORN;
  }
  if (baby.expectedDate) {
    return BabyProfileMode.DUE;
  }
  throw new Error('宝宝档案缺少出生日期或预产期');
}

export interface BabyDueFields {
  profileMode: BabyProfileMode;
  daysUntilDue: number | null;
  overdueDays: number | null;
  pregnancyWeek: number | null;
  isOverdueWarning: boolean;
  dueAgeLabel: string | null;
}

export function buildBabyDueFields(
  baby: Pick<Baby, 'birthDate' | 'expectedDate'>,
): BabyDueFields {
  const profileMode = resolveBabyProfileMode(baby);
  if (profileMode === BabyProfileMode.BORN || !baby.expectedDate) {
    return {
      profileMode,
      daysUntilDue: null,
      overdueDays: null,
      pregnancyWeek: null,
      isOverdueWarning: false,
      dueAgeLabel: null,
    };
  }

  const status = computeDueDateStatus(baby.expectedDate);
  return {
    profileMode,
    daysUntilDue: status.daysUntilDue,
    overdueDays: status.overdueDays,
    pregnancyWeek: status.pregnancyWeek,
    isOverdueWarning: status.isOverdueWarning,
    dueAgeLabel: buildDueAgeLabel(status),
  };
}

