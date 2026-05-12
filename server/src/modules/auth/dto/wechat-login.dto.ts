import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

/**
 * 微信小程序登录入参
 *
 * - code            : wx.login() 拿到的临时登录凭证，5 分钟内有效
 * - encryptedData   : 微信侧的手机号加密数据（AES-128-CBC）
 * - iv              : 对应加密初始向量
 *
 * 三者必须同时提供，缺一不可解密手机号；
 * 如业务后续允许「先登录、再绑定手机号」，可拆为两个接口而非放宽校验。
 */
export class WeChatLoginDto {
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  code!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(2048)
  encryptedData!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(64)
  iv!: string;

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
