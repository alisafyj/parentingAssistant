import { HttpException } from '@nestjs/common';

/**
 * 业务异常：与 HTTP 状态码对齐的 `code`，便于前端与监系统一处理。
 *
 * 在 {@link AllExceptionsFilter} 中会与其他异常一并格式化为
 * `{ code, data: null, message }`，且不向外抛出堆栈。
 */
export class BusinessException extends HttpException {
  constructor(
    /** 业务/HTTP 对齐错误码，如 400、401、404 */
    code: number,
    message: string,
  ) {
    super(message, code);
  }
}
