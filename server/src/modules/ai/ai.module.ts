/**
 * AI 助手模块。
 *
 * 管理会话历史、安全围栏与 DeepSeek 调用。
 */
import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BabyModule } from '../baby/baby.module';
import { CareModule } from '../care/care.module';
import { AiController } from './ai.controller';
import { AiPromptService } from './ai-prompt.service';
import { AiSafetyService } from './ai-safety.service';
import { AiPresetContentService } from './ai-preset-content.service';
import { AiService } from './ai.service';
import { AiMessage } from './entities/ai-message.entity';
import { AiSession } from './entities/ai-session.entity';
import { DeepSeekProvider } from './providers/deepseek.provider';
import { SpeechToTextService } from './speech-to-text.service';

@Module({
  imports: [
    BabyModule,
    CareModule,
    HttpModule,
    TypeOrmModule.forFeature([AiSession, AiMessage]),
  ],
  controllers: [AiController],
  providers: [
    AiService,
    AiPresetContentService,
    AiSafetyService,
    AiPromptService,
    DeepSeekProvider,
    SpeechToTextService,
  ],
  exports: [AiService],
})
export class AiModule {}
