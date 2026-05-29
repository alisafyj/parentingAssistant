import { IsBoolean, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class PatchHospitalBagDto {
  @IsUUID('4')
  babyId!: string;

  @IsBoolean()
  checked!: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
