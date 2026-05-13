import { Transform } from 'class-transformer';
import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

/**
 * 微信小程序登录入参
 *
 * - code            : 必填，wx.login()
 * - encryptedData/iv: 可选且须成对出现；用于 getPhoneNumber 解密绑定手机号
 * - 二者均不传时    : 仅按 openid 登录/建档，不要求手机号
 */
export class WeChatLoginDto {
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  code!: string;

  @Transform(({ value }) =>
    value === '' || value === null || value === undefined ? undefined : value,
  )
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(2048)
  encryptedData?: string;

  @Transform(({ value }) =>
    value === '' || value === null || value === undefined ? undefined : value,
  )
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(64)
  iv?: string;

  /** 可选：前端传上来的微信昵称（getUserProfile） */
  @IsOptional()
  @IsString()
  @MaxLength(64)
  nickname?: string;

  /** 可选：前端传上来的头像 URL */
  @IsOptional()
  @IsString()
  @MaxLength(512)
  avatarUrl?: string;
}
