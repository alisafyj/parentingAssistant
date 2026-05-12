import { Global, Module } from '@nestjs/common';
import { EncryptionService } from './crypto/encryption.service';

/**
 * 全局通用模块
 *
 * 通过 @Global 标记后，业务模块无需在 imports 中重复声明即可注入
 * {@link EncryptionService}，简化跨模块复用。
 */
@Global()
@Module({
  providers: [EncryptionService],
  exports: [EncryptionService],
})
export class CommonModule {}
