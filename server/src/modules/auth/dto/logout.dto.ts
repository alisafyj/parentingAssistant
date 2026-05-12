import { IsOptional, IsString, MinLength } from 'class-validator';

/**
 * 登出入参
 * - refreshToken 可选；若提供，则一并从白名单删除，避免续期复活。
 */
export class LogoutDto {
  @IsOptional()
  @IsString()
  @MinLength(10)
  refreshToken?: string;
}
