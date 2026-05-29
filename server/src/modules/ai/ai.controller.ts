/**
 * AI 助手 HTTP 接口。
 */
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import type { Response } from 'express';
import { SkipResponseWrap } from '../../common/decorators/skip-response-wrap.decorator';
import {
  AuthUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { AiPresetContentService } from './ai-preset-content.service';
import { AiService } from './ai.service';
import { PresetQuestionsQueryDto } from './dto/preset-questions-query.dto';
import { SpeechToTextService } from './speech-to-text.service';
import { CreateAiSessionDto } from './dto/create-ai-session.dto';
import { ListAiSessionsQueryDto } from './dto/list-ai-sessions-query.dto';
import { SendAiMessageDto } from './dto/send-ai-message.dto';
import type { AiStreamEventName } from './interfaces/ai-stream-events.interface';

function writeSseEvent(
  res: Response,
  event: AiStreamEventName,
  data: unknown,
): void {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

@Controller('ai')
export class AiController {
  constructor(
    private readonly aiService: AiService,
    private readonly aiPresetContentService: AiPresetContentService,
    private readonly speechToTextService: SpeechToTextService,
  ) {}

  /** 按宝宝模式返回 AI 预设问题分类。 */
  @Get('preset-questions')
  getPresetQuestions(
    @CurrentUser() user: AuthUser,
    @Query() query: PresetQuestionsQueryDto,
  ) {
    return this.aiPresetContentService.getPresetQuestionsForUser(
      user.userId,
      query.babyId,
    );
  }

  /** 新建独立 AI 会话。 */
  @Post('sessions')
  createSession(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateAiSessionDto,
  ) {
    return this.aiService.createSession(user.userId, dto);
  }

  /** AI 历史会话列表。 */
  @Get('sessions')
  listSessions(
    @CurrentUser() user: AuthUser,
    @Query() query: ListAiSessionsQueryDto,
  ) {
    return this.aiService.listSessions(user.userId, query);
  }

  /** AI 会话详情。 */
  @Get('sessions/:id')
  getSession(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) sessionId: string,
  ) {
    return this.aiService.getSession(user.userId, sessionId);
  }

  /** 删除 AI 会话（历史页左滑删除）。 */
  @Delete('sessions/:id')
  deleteSession(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) sessionId: string,
  ) {
    return this.aiService.deleteSession(user.userId, sessionId);
  }

  /** 发送消息并获取通用结构化回复。 */
  @Post('sessions/:id/messages')
  sendMessage(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) sessionId: string,
    @Body() dto: SendAiMessageDto,
  ) {
    return this.aiService.sendMessage(user.userId, sessionId, dto);
  }

  /**
   * 流式发送消息（SSE）。
   *
   * 小程序端通过 enableChunked + onChunkReceived 消费事件流。
   */
  @Post('sessions/:id/messages/stream')
  @SkipResponseWrap()
  async sendMessageStream(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) sessionId: string,
    @Body() dto: SendAiMessageDto,
    @Res() res: Response,
  ): Promise<void> {
    res.status(200);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    try {
      await this.aiService.sendMessageStream(
        user.userId,
        sessionId,
        dto,
        (event, data) => writeSseEvent(res, event, data),
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'AI 服务暂时不可用，请稍后再试';
      writeSseEvent(res, 'error', { message });
    } finally {
      res.end();
    }
  }

  /**
   * 语音转文字（个人小程序可用：RecorderManager 录音后上传）。
   * POST /api/ai/speech-to-text multipart field: file
   */
  @Post('speech-to-text')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 4 * 1024 * 1024 },
    }),
  )
  speechToText(@UploadedFile() file: Express.Multer.File) {
    return this.speechToTextService.transcribe(file);
  }
}
