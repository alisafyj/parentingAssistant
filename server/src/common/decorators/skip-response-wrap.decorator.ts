import { SetMetadata } from '@nestjs/common';

/**
 * 跳过全局 `{ code, data, message }` 响应包装（如文件流、SSE、代理直写 response）。
 */
export const SKIP_RESPONSE_WRAP_KEY = 'skipResponseWrap';

export const SkipResponseWrap = () => SetMetadata(SKIP_RESPONSE_WRAP_KEY, true);
