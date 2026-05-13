import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

/**
 * 微信小程序登录入参
 *
 * - code            : wx.login() 拿到的临时登录凭证，5 分钟内有效
 * - encryptedData   : 可选，getPhoneNumber 得到的手机号密文
 * - iv              : 可选，与 encryptedData 成对出现；二者都缺省则仅按 openid 建档/登录
 */
export class WeChatLoginDto {
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  code!: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(2048)
  encryptedData?: string;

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
