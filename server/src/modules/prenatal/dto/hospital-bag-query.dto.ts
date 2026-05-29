import { IsOptional, IsUUID } from 'class-validator';

export class HospitalBagQueryDto {
  @IsOptional()
  @IsUUID('4')
  babyId?: string;
}
