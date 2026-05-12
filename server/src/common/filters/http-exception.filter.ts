import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';

/**
 * 全局异常过滤器
 *
 * 统一响应格式（.cursorrules）：
 *   { code: number, data: null, message: string }
 *
 * - HttpException：原样保留 status / message；
 * - 其它异常：500 + 「服务器内部错误」（错误细节仅打日志，不下发）。
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();

    let status: number;
    let message: string;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') {
        message = res;
      } else if (
        typeof res === 'object' &&
        res !== null &&
        'message' in res
      ) {
        const raw = (res as { message: string | string[] }).message;
        message = Array.isArray(raw)
          ? raw[0]
          : (raw ?? exception.message);
      } else {
        message = exception.message;
      }
    } else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
      message = '服务器内部错误';
      this.logger.error(
        '未捕获异常',
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    response.status(status).json({
      code: status,
      data: null,
      message,
    });
  }
}
