import {
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { createDecipheriv } from 'crypto';
import { WeChatService } from './wechat.service';

/**
 * 微信加密数据解密返回结构（手机号场景）
 * @see https://developers.weixin.qq.com/miniprogram/dev/framework/open-ability/getPhoneNumber.html
 */
export interface WeChatPhoneInfo {
  phoneNumber: string;
  purePhoneNumber: string;
  countryCode: string;
  watermark: {
    timestamp: number;
    appid: string;
  };
}

@Injectable()
export class WeChatCryptoService {
  private readonly logger = new Logger(WeChatCryptoService.name);

  constructor(private readonly wechat: WeChatService) {}

  /**
   * 解密微信小程序传回的 encryptedData。
   *
   * 算法：AES-128-CBC + PKCS#7 padding
   *   key        = base64(session_key)
   *   iv         = base64(iv)
   *   ciphertext = base64(encryptedData)
   *
   * 注意：
   * - 校验 watermark.appid 必须等于当前小程序 appid，防止用其它小程序的密文重放；
   * - 解密失败不向外暴露错误细节，统一抛 BadRequestException。
   */
  decryptPhoneInfo(
    sessionKey: string,
    iv: string,
    encryptedData: string,
  ): WeChatPhoneInfo {
    let decryptedJson: string;
    try {
      const keyBuf = Buffer.from(sessionKey, 'base64');
      const ivBuf = Buffer.from(iv, 'base64');
      const dataBuf = Buffer.from(encryptedData, 'base64');

      const decipher = createDecipheriv('aes-128-cbc', keyBuf, ivBuf);
      decipher.setAutoPadding(true);
      const decrypted = Buffer.concat([
        decipher.update(dataBuf),
        decipher.final(),
      ]);
      decryptedJson = decrypted.toString('utf8');
    } catch (err) {
      this.logger.warn('微信手机号解密失败');
      throw new BadRequestException('手机号解密失败，请重试');
    }

    let info: WeChatPhoneInfo;
    try {
      info = JSON.parse(decryptedJson);
    } catch (err) {
      throw new BadRequestException('手机号数据格式异常');
    }

    if (
      !info?.watermark?.appid ||
      !this.wechat.verifyWatermarkAppId(info.watermark.appid)
    ) {
      this.logger.warn('微信手机号 watermark.appid 校验失败');
      throw new BadRequestException('手机号数据来源校验失败');
    }

    if (!info.phoneNumber) {
      throw new BadRequestException('未获取到手机号');
    }

    return info;
  }
}
