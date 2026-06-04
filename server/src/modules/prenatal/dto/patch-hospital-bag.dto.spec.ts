import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { PatchHospitalBagDto } from './patch-hospital-bag.dto';

function validateDto(payload: Record<string, unknown>) {
  const dto = plainToInstance(PatchHospitalBagDto, payload, {
    enableImplicitConversion: true,
  });
  return validateSync(dto);
}

describe('PatchHospitalBagDto', () => {
  const babyId = '00000000-0000-4000-8000-000000000000';

  it('接受真正的 boolean checked', () => {
    expect(validateDto({ babyId, checked: true })).toHaveLength(0);
    expect(validateDto({ babyId, checked: false })).toHaveLength(0);
  });

  it('拒绝字符串形式的 checked，避免隐式转换为 true', () => {
    expect(validateDto({ babyId, checked: 'yes' })).toHaveLength(1);
    expect(validateDto({ babyId, checked: 'false' })).toHaveLength(1);
    expect(validateDto({ babyId, checked: 'true' })).toHaveLength(1);
  });
});
