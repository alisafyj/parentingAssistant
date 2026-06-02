import { IsArray, IsBoolean, IsIn } from 'class-validator';
import {
  CLASS2_VACCINE_SERIES_KEYS,
  HealthScheduleVaccineSeriesKey,
} from '../health-schedule-series.constant';

export class UpdatePlanPreferencesDto {
  @IsBoolean()
  usePentavalentReplacement!: boolean;

  @IsArray()
  @IsIn(CLASS2_VACCINE_SERIES_KEYS, { each: true })
  enabledSeries!: HealthScheduleVaccineSeriesKey[];
}

export class PreviewPlanPreferencesDto extends UpdatePlanPreferencesDto {}
