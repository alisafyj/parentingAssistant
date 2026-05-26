/**
 * 媒体 CDN 模块
 */
import { Global, Module } from '@nestjs/common';
import { MediaService } from '../../common/media/media.service';
import { MediaController } from './media.controller';

@Global()
@Module({
  controllers: [MediaController],
  providers: [MediaService],
  exports: [MediaService],
})
export class MediaModule {}
