import { SetMetadata } from '@nestjs/common';

/**
 * 用于标记「无需登录」即可访问的接口。
 *
 * 使用方式：
 *   @Public()
 *   @Post('login')
 *   login() { ... }
 *
 * 注意：必须配合 JwtAuthGuard 中通过 Reflector 读取 IS_PUBLIC_KEY 才生效；
 *      因为本项目把 JwtAuthGuard 注册为全局 APP_GUARD，
 *      所以默认所有接口都需要登录，仅靠该装饰器逐个放行。
 */
export const IS_PUBLIC_KEY = 'isPublic';

export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
