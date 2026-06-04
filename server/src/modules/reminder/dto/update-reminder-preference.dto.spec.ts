import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { UpdateReminderPreferenceDto } from './update-reminder-preference.dto';

function validateDto(payload: Record<string, unknown>) {
  const dto = plainToInstance(UpdateReminderPreferenceDto, payload, {
    enableImplicitConversion: true,
  });
  return validateSync(dto);
}

describe('UpdateReminderPreferenceDto', () => {
  it('接受真正的 boolean 提醒开关', () => {
    expect(
      validateDto({
        vaccineEnabled: true,
        checkupEnabled: false,
        dailySummaryEnabled: true,
      }),
    ).toHaveLength(0);
  });

  it('拒绝字符串形式的 boolean，避免隐式转换为 true', () => {
    expect(validateDto({ vaccineEnabled: 'yes' })).toHaveLength(1);
    expect(validateDto({ vaccineEnabled: 'false' })).toHaveLength(1);
    expect(validateDto({ checkupEnabled: 'true' })).toHaveLength(1);
    expect(validateDto({ dailySummaryEnabled: 1 })).toHaveLength(1);
  });
});
