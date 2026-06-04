import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

function preserveRawValue({ obj, key }: { obj: Record<string, unknown>; key: string }) {
  return obj[key];
}

export class PatchHospitalBagDto {
  @IsUUID('4')
  babyId!: string;

  @Transform(preserveRawValue)
  @IsBoolean()
  checked!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
