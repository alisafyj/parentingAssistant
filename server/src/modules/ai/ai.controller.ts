/**
 * AI 助手 HTTP 接口。
 */
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { SkipResponseWrap } from '../../common/decorators/skip-response-wrap.decorator';
import {
  AuthUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { AiService } from './ai.service';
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
  constructor(private readonly aiService: AiService) {}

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

  /** 发送消息并获取五段式结构化回复。 */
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
}
