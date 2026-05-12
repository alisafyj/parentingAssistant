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
import { SKIP_RESPONSE_WRAP_KEY } from '../decorators/skip-response-wrap.decorator';

/**
 * 将 Controller 返回值统一包装为：
 * `{ code: HTTP 状态码（默认 200）, data, message: 'ok' }`
 *
 * - 与 {@link AllExceptionsFilter} 的错误体 `code` 使用同一语义（对齐 .cursorrules）；
 * - `@HttpCode(204)` / NO_CONTENT 不包装，避免破坏「无响应体」约定；
 * - 若返回值已是 `{ code, data, message }` 信封，则不再二次包装；
 * - `StreamableFile`、{@link SkipResponseWrap} 标记的接口原样透传。
 *
 * Nest 通过 `@HttpCode()` 写入的元数据由 {@link HTTP_CODE_METADATA} 标识。
 */
@Injectable()
export class TransformResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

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

        const status =
          this.reflector.getAllAndOverride<number>(HTTP_CODE_METADATA, [
            context.getHandler(),
            context.getClass(),
          ]) ?? HttpStatus.OK;

        if (status === HttpStatus.NO_CONTENT) {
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

        return {
          code: status,
          data: data ?? null,
          message: 'ok',
        };
      }),
    );
  }
}
