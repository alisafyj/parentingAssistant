import { IsUUID } from 'class-validator';

export class ReminderPreferenceQueryDto {
  @IsUUID('4')
  babyId!: string;
}
