import { BullModule } from '@nestjs/bull';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CommonModule } from './common/common.module';
import { TransformInterceptor } from './common/interceptors/transform.interceptor';
import { typeOrmSslOption } from './config/database-env.util';
import { AuthModule } from './modules/auth/auth.module';
import { ExportModule } from './modules/export/export.module';
import { ReminderModule } from './modules/reminder/reminder.module';
import { ReportModule } from './modules/report/report.module';
import { AiModule } from './modules/ai/ai.module';
import { JwtAuthGuard } from './modules/auth/guards/jwt-auth.guard';
import { BabyModule } from './modules/baby/baby.module';
import { EducationModule } from './modules/education/education.module';
import { GrowthModule } from './modules/growth/growth.module';
import { HomeModule } from './modules/home/home.module';
import { PrenatalModule } from './modules/prenatal/prenatal.module';
import { MediaModule } from './modules/media/media.module';
import { HealthScheduleModule } from './modules/health-schedule/health-schedule.module';
import { CareModule } from './modules/care/care.module';
import { NutritionModule } from './modules/nutrition/nutrition.module';
import { RedisModule } from './modules/redis/redis.module';
import { UserModule } from './modules/user/user.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const url =
          config.get<string>('DATABASE_URL') ??
          config.get<string>('DATABASE_URI');
        if (!url?.trim()) {
          throw new Error(
            '请配置 DATABASE_URL（PostgreSQL 连接串），例如：postgresql://user:pass@127.0.0.1:5432/xiaozhou_baby',
          );
        }
        return {
          type: 'postgres' as const,
          url: url.trim(),
          ssl: typeOrmSslOption(config),
          entities: [__dirname + '/**/*.entity{.ts,.js}'],
          synchronize: true,
          logging: false,
        };
      },
    }),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        redis: {
          host: config.get<string>('REDIS_HOST', '127.0.0.1'),
          port: config.get<number>('REDIS_PORT', 6379),
          password: config.get<string>('REDIS_PASSWORD') || undefined,
        },
      }),
    }),
    CommonModule,
    MediaModule,
    RedisModule,
    UserModule,
    BabyModule,
    GrowthModule,
    NutritionModule,
    HealthScheduleModule,
    CareModule,
    EducationModule,
    AiModule,
    HomeModule,
    PrenatalModule,
    AuthModule,
    ReminderModule,
    ReportModule,
    ExportModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: TransformInterceptor,
    },
  ],
})
export class AppModule {}
