/**
 * 媒体资源配置接口（公开，供小程序启动时拉取 CDN 前缀）
 */
import { Controller, Get } from '@nestjs/common';
import { Public } from '../../common/decorators/public.decorator';
import { MediaService } from '../../common/media/media.service';

@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Public()
  @Get('config')
  getConfig(): { cdnBaseUrl: string } {
    return {
      cdnBaseUrl: this.mediaService.getCdnBaseUrl(),
    };
  }
}
