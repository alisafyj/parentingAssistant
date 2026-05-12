import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserModule } from '../user/user.module';
import { AuthTokenStore } from './auth-token.store';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AccessTokenRevocation } from './entities/access-token-revocation.entity';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { WeChatCryptoService } from './services/wechat-crypto.service';
import { WeChatService } from './services/wechat.service';
import { JwtStrategy } from './strategies/jwt.strategy';

/**
 * 认证模块
 *
 * - JwtModule 仅在签发/解签时按需传入 secret 与 expiresIn，
 *   故此处只 register 一个空实例（也保证 JwtService 可被注入）；
 * - PassportModule 设置默认策略为 'jwt'，与 JwtStrategy 名称对应；
 * - JwtAuthGuard 通过 APP_GUARD 在 AppModule 注册全局生效。
 */
@Module({
  imports: [
    ConfigModule,
    HttpModule.register({
      timeout: 5000,
      maxRedirects: 0,
    }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({}),
    TypeOrmModule.forFeature([AccessTokenRevocation]),
    UserModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthTokenStore,
    WeChatService,
    WeChatCryptoService,
    JwtStrategy,
    JwtAuthGuard,
  ],
  exports: [AuthService, JwtAuthGuard],
})
export class AuthModule {}
