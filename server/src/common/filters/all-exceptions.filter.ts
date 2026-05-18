import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { BusinessException } from '../exceptions/business.exception';

/**
 * 全局异常过滤器
 *
 * 输出统一为：`{ code: number, data: null, message: string }`
 * - {@link BusinessException} / {@link HttpException}：使用对应状态码与提示文案；
 * - 其他异常：HTTP 500，`message` 固定为「服务器内部错误」，堆栈仅写日志。
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<{
      status: (c: number) => { json: (b: unknown) => void };
    }>();

    let status: number;
    let message: string;

    if (exception instanceof BusinessException) {
      status = exception.getStatus();
      message = this.extractHttpMessage(exception);
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      message = this.extractHttpMessage(exception);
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

  private extractHttpMessage(exception: HttpException): string {
    const res = exception.getResponse();
    if (typeof res === 'string') {
      return res;
    }
    if (typeof res === 'object' && res !== null && 'message' in res) {
      const raw = (res as { message: string | string[] }).message;
      return Array.isArray(raw) ? raw[0] : raw ?? exception.message;
    }
    return exception.message;
  }
}
