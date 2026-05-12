import { IsString, MinLength } from 'class-validator';

export class RefreshTokenDto {
  /** 客户端持有的 refresh token */
  @IsString()
  @MinLength(10)
  refreshToken!: string;
}
