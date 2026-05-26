/**
 * 媒体 CDN 模块
 */
import { Global, Module } from '@nestjs/common';
import { MediaService } from '../../common/media/media.service';
import { TosStorageService } from '../../common/media/tos-storage.service';
import { MediaController } from './media.controller';

@Global()
@Module({
  controllers: [MediaController],
  providers: [MediaService, TosStorageService],
  exports: [MediaService, TosStorageService],
})
export class MediaModule {}
