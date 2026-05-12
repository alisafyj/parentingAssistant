/**
 * 后端统一响应（与 Nest 全局拦截器 / 异常过滤器一致）
 */
export interface ApiEnvelope<T> {
  code: number
  data: T
  message: string
}

/** 业务层可捕获的接口错误（code !== 200 且非 401 刷新场景） */
export class ApiBusinessError extends Error {
  readonly name = 'ApiBusinessError'

  constructor(
    readonly code: number,
    message: string,
  ) {
    super(message)
  }
}
