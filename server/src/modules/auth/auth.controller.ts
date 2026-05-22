import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import {
  AuthUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { AuthService } from './auth.service';
import { LogoutDto } from './dto/logout.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { WeChatLoginDto } from './dto/wechat-login.dto';

/**
 * 认证相关 HTTP 接口
 *
 * 路由前缀（main.ts 设置 `app.setGlobalPrefix('api')` 后实际为 `/api/auth/...`）：
 * - POST /auth/login    微信登录（公开）：仅需 code；可选 encryptedData+iv 绑定手机号
 * - POST /auth/refresh  刷新 access token（公开，凭 refresh token 自身鉴权）
 * - POST /auth/logout   登出（需登录，把当前 access 加黑名单）
 * - DELETE /auth/account 注销账户（需登录，删除用户相关数据）
 */
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: WeChatLoginDto) {
    return this.authService.loginWithWeChat(dto);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto.refreshToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@CurrentUser() user: AuthUser, @Body() body: LogoutDto) {
    await this.authService.logout(
      user.userId,
      user.jti,
      user.exp,
      body?.refreshToken,
    );
    return { success: true };
  }

  @Delete('account')
  @HttpCode(HttpStatus.OK)
  async deleteAccount(@CurrentUser() user: AuthUser) {
    await this.authService.deleteAccount(user.userId, user.jti, user.exp);
    return { success: true };
  }
}
