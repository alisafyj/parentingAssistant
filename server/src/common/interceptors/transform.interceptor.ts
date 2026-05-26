import {
  CallHandler,
  ExecutionContext,
  HttpStatus,
  Injectable,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import { HTTP_CODE_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { MediaService } from '../media/media.service';
import { SKIP_RESPONSE_WRAP_KEY } from '../decorators/skip-response-wrap.decorator';

/** 与 .cursorrules 一致的成功业务码（HTTP 层仍为 2xx，仅响应体语义） */
export const API_SUCCESS_CODE = 200 as const;

export const API_SUCCESS_MESSAGE = 'success' as const;

/**
 * 成功响应统一信封：`{ code: 200, data, message: 'success' }`
 *
 * 说明：
 * - `code` 固定为 200，表示业务成功（与 .cursorrules 中成功枚举一致）；
 * - HTTP 状态码仍可依 `@HttpCode()` 为 201 等，但响应体 `code` 仍用 200，避免双体系混淆时以本拦截器为准；
 * - `@HttpCode(204)` 不包装，避免无响应体语义被破坏。
 */
@Injectable()
export class TransformInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly mediaService: MediaService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      map((data) => {
        if (
          this.reflector.getAllAndOverride<boolean>(SKIP_RESPONSE_WRAP_KEY, [
            context.getHandler(),
            context.getClass(),
          ])
        ) {
          return data;
        }

        if (data instanceof StreamableFile) {
          return data;
        }

        const httpStatus =
          this.reflector.getAllAndOverride<number>(HTTP_CODE_METADATA, [
            context.getHandler(),
            context.getClass(),
          ]) ?? HttpStatus.OK;

        if (httpStatus === HttpStatus.NO_CONTENT) {
          return data;
        }

        const isEnvelope =
          data !== null &&
          typeof data === 'object' &&
          !Array.isArray(data) &&
          'code' in data &&
          'data' in data &&
          'message' in data;

        if (isEnvelope) {
          return data;
        }

        const resolvedBody = this.mediaService.resolvePayload(data ?? null);

        return {
          code: API_SUCCESS_CODE,
          data: resolvedBody ?? null,
          message: API_SUCCESS_MESSAGE,
        };
      }),
    );
  }
}
