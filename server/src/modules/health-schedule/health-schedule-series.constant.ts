/**
 * 二类疫苗系列与标准库 code 的映射（管理计划页开关用）
 */
export const HEALTH_SCHEDULE_VACCINE_SERIES = {
  pentavalent: {
    label: '五联疫苗',
    doseCount: 3,
    codePrefix: 'pentavalent_',
  },
  pcv13: {
    label: '13价肺炎',
    doseCount: 4,
    codePrefix: 'pcv13_',
  },
  rotavirus: {
    label: '口服轮状',
    doseCount: 2,
    codePrefix: 'rotavirus_',
  },
  varicella: {
    label: '水痘',
    doseCount: 2,
    codePrefix: 'varicella_',
  },
  ev71: {
    label: 'EV71（手足口）',
    doseCount: 2,
    codePrefix: 'ev71_',
  },
  influenza: {
    label: '流感疫苗',
    doseCount: 1,
    codePrefix: 'influenza_',
  },
} as const;

export type HealthScheduleVaccineSeriesKey = keyof typeof HEALTH_SCHEDULE_VACCINE_SERIES;

export const CLASS2_VACCINE_SERIES_KEYS: HealthScheduleVaccineSeriesKey[] = [
  'pentavalent',
  'pcv13',
  'rotavirus',
  'varicella',
  'ev71',
  'influenza',
];

/** 家长关闭系列时写入 skip_reason，便于再次开启时识别 */
export const SERIES_DISABLED_SKIP_REASON = '家长关闭该系列';

/** 流感默认不纳入，写入 disabled 列表 */
export const INFLUENZA_DEFINITION_CODE = 'influenza_annual';

export function resolveSeriesKeyFromCode(
  code: string,
): HealthScheduleVaccineSeriesKey | null {
  for (const key of CLASS2_VACCINE_SERIES_KEYS) {
    const { codePrefix } = HEALTH_SCHEDULE_VACCINE_SERIES[key];
    if (key === 'influenza') {
      if (code === INFLUENZA_DEFINITION_CODE) {
        return 'influenza';
      }
      continue;
    }
    if (code.startsWith(codePrefix)) {
      return key;
    }
  }
  return null;
}

export function collectDefinitionCodesForSeries(
  seriesKey: HealthScheduleVaccineSeriesKey,
  allCodes: string[],
): string[] {
  if (seriesKey === 'influenza') {
    return allCodes.filter((c) => c === INFLUENZA_DEFINITION_CODE);
  }
  const prefix = HEALTH_SCHEDULE_VACCINE_SERIES[seriesKey].codePrefix;
  return allCodes.filter((c) => c.startsWith(prefix));
}
