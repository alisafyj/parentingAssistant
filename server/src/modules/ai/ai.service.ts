import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusinessException } from '../../common/exceptions/business.exception';
import { BabyService } from '../baby/baby.service';
import { CareService } from '../care/care.service';
import { Baby } from '../baby/entities/baby.entity';
import { AiPromptService } from './ai-prompt.service';
import { AiSafetyService } from './ai-safety.service';
import { CreateAiSessionDto } from './dto/create-ai-session.dto';
import { ListAiSessionsQueryDto } from './dto/list-ai-sessions-query.dto';
import { SendAiMessageDto } from './dto/send-ai-message.dto';
import { AiMessage } from './entities/ai-message.entity';
import { AiSession } from './entities/ai-session.entity';
import { AiMessageRole } from './enums/ai-message-role.enum';
import { AiSafetyFlag } from './enums/ai-safety-flag.enum';
import { AiSessionStatus } from './enums/ai-session-status.enum';
import { AiStreamEmitter } from './interfaces/ai-stream-events.interface';
import type {
  AiMessageView,
  AiSessionDetailView,
  AiSessionListView,
} from './interfaces/ai-message-view.interface';
import { DeepSeekProvider } from './providers/deepseek.provider';

const CONTEXT_TTL_MS = 24 * 60 * 60 * 1000;

export type {
  AiMessageView,
  AiSessionDetailView,
  AiSessionListItem,
  AiSessionListView,
} from './interfaces/ai-message-view.interface';

/**
 * AI 助手应用服务。
 *
 * 负责会话权限、上下文切断、消息持久化与 DeepSeek 调用编排。
 */
@Injectable()
export class AiService {
  constructor(
    private readonly babyService: BabyService,
    private readonly careService: CareService,
    private readonly safety: AiSafetyService,
    private readonly prompt: AiPromptService,
    private readonly deepSeek: DeepSeekProvider,
    @InjectRepository(AiSession)
    private readonly sessionRepo: Repository<AiSession>,
    @InjectRepository(AiMessage)
    private readonly messageRepo: Repository<AiMessage>,
  ) {}

  async createSession(
    userId: string,
    dto: CreateAiSessionDto,
  ): Promise<AiSessionDetailView> {
    const baby = await this.resolveBaby(userId, dto.babyId);
    const session = await this.sessionRepo.save(
      this.sessionRepo.create({
        userId,
        babyId: baby.id,
        title: '新对话',
        status: AiSessionStatus.ACTIVE,
      }),
    );

    return {
      id: session.id,
      title: session.title,
      babyId: session.babyId,
      messages: [],
    };
  }

  async listSessions(
    userId: string,
    query: ListAiSessionsQueryDto,
  ): Promise<AiSessionListView> {
    const page = query.page;
    const limit = query.limit;
    const [sessions, total] = await this.sessionRepo.findAndCount({
      where: { userId, status: AiSessionStatus.ACTIVE },
      order: { updatedAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    const items = await Promise.all(
      sessions.map(async (session) => {
        const sortAt = session.lastMessageAt ?? session.updatedAt;
        return {
          id: session.id,
          title: session.title,
          summary: await this.getSessionSummary(session.id),
          updatedAt:
            sortAt instanceof Date ? sortAt.toISOString() : String(sortAt ?? ''),
        };
      }),
    );

    return { items, total, page, limit };
  }

  async getSession(
    userId: string,
    sessionId: string,
  ): Promise<AiSessionDetailView> {
    const session = await this.getOwnedSession(userId, sessionId);
    const messages = await this.messageRepo.find({
      where: { sessionId: session.id },
      order: { createdAt: 'ASC' },
    });

    return {
      id: session.id,
      title: session.title,
      babyId: session.babyId,
      messages: messages.map(AiService.toMessageView),
    };
  }

  async deleteSession(userId: string, sessionId: string): Promise<{ success: true }> {
    const session = await this.getOwnedSession(userId, sessionId);
    session.status = AiSessionStatus.DELETED;
    await this.sessionRepo.save(session);
    return { success: true };
  }

  async sendMessage(
    userId: string,
    sessionId: string,
    dto: SendAiMessageDto,
  ) {
    const content = dto.content.trim();
    const session = await this.getOwnedSession(userId, sessionId);
    const baby = await this.babyService.assertUserCanAccessBaby(
      session.babyId,
      userId,
    );
    const safetyResult = this.safety.check(content);
    const now = new Date();

    const userMessage = await this.messageRepo.save(
      this.messageRepo.create({
        sessionId: session.id,
        role: AiMessageRole.USER,
        content,
        safetyFlag: safetyResult.emergency
          ? AiSafetyFlag.EMERGENCY
          : AiSafetyFlag.NORMAL,
        metadata: safetyResult.emergency
          ? { matchedKeywords: safetyResult.matchedKeywords }
          : null,
      }),
    );

    if (session.title === '新对话') {
      session.title = AiService.buildTitle(content);
    }

    if (safetyResult.emergency && safetyResult.response) {
      const emergencyContent = safetyResult.response as unknown as Record<
        string,
        unknown
      >;
      const assistantMessage = await this.messageRepo.save(
        this.messageRepo.create({
          sessionId: session.id,
          role: AiMessageRole.ASSISTANT,
          content: safetyResult.response.message,
          structuredContent: emergencyContent,
          safetyFlag: AiSafetyFlag.EMERGENCY,
          metadata: { matchedKeywords: safetyResult.matchedKeywords },
        } as Partial<AiMessage>),
      );
      await this.touchSession(session, now, true);

      return {
        sessionId: session.id,
        userMessage: AiService.toMessageView(userMessage),
        assistantMessage: AiService.toMessageView(assistantMessage),
        emergency: safetyResult.response,
      };
    }

    const contextExpired = AiService.isContextExpired(session, now);
    const history = contextExpired
      ? []
      : await this.messageRepo.find({
          where: { sessionId: session.id, safetyFlag: AiSafetyFlag.NORMAL },
          order: { createdAt: 'ASC' },
          take: 12,
        });

    const careContext = AiService.resolveCareContext(
      this.careService,
      dto.careTopicCode,
    );
    const completion = await this.deepSeek.complete(
      this.prompt.buildMessages(
        baby,
        content,
        history,
        contextExpired,
        careContext,
      ),
    );
    const assistantMessage = await this.messageRepo.save(
      this.messageRepo.create({
        sessionId: session.id,
        role: AiMessageRole.ASSISTANT,
        content: AiService.buildAnswerSummary(completion.answer),
        structuredContent: completion.answer,
        safetyFlag: AiSafetyFlag.NORMAL,
        metadata: { model: completion.model },
      }),
    );
    await this.touchSession(session, now, false);

    return {
      sessionId: session.id,
      contextExpired,
      userMessage: AiService.toMessageView(userMessage),
      assistantMessage: AiService.toMessageView(assistantMessage),
    };
  }

  /**
   * 流式发送消息：通过 SSE 推送展示文本，结束后返回完整结构化回答。
   */
  async sendMessageStream(
    userId: string,
    sessionId: string,
    dto: SendAiMessageDto,
    emit: AiStreamEmitter,
  ): Promise<void> {
    const content = dto.content.trim();
    const session = await this.getOwnedSession(userId, sessionId);
    const baby = await this.babyService.assertUserCanAccessBaby(
      session.babyId,
      userId,
    );
    const safetyResult = this.safety.check(content);
    const now = new Date();

    const userMessage = await this.messageRepo.save(
      this.messageRepo.create({
        sessionId: session.id,
        role: AiMessageRole.USER,
        content,
        safetyFlag: safetyResult.emergency
          ? AiSafetyFlag.EMERGENCY
          : AiSafetyFlag.NORMAL,
        metadata: safetyResult.emergency
          ? { matchedKeywords: safetyResult.matchedKeywords }
          : null,
      }),
    );

    if (session.title === '新对话') {
      session.title = AiService.buildTitle(content);
    }

    const contextExpired = AiService.isContextExpired(session, now);

    emit('meta', {
      sessionId: session.id,
      userMessage: AiService.toMessageView(userMessage),
      contextExpired: contextExpired || undefined,
    });

    if (safetyResult.emergency && safetyResult.response) {
      const emergencyContent = safetyResult.response as unknown as Record<
        string,
        unknown
      >;
      const assistantMessage = await this.messageRepo.save(
        this.messageRepo.create({
          sessionId: session.id,
          role: AiMessageRole.ASSISTANT,
          content: safetyResult.response.message,
          structuredContent: emergencyContent,
          safetyFlag: AiSafetyFlag.EMERGENCY,
          metadata: { matchedKeywords: safetyResult.matchedKeywords },
        } as Partial<AiMessage>),
      );
      await this.touchSession(session, now, true);

      emit('emergency', {
        sessionId: session.id,
        userMessage: AiService.toMessageView(userMessage),
        assistantMessage: AiService.toMessageView(assistantMessage),
        emergency: safetyResult.response,
      });
      return;
    }

    const history = contextExpired
      ? []
      : await this.messageRepo.find({
          where: { sessionId: session.id, safetyFlag: AiSafetyFlag.NORMAL },
          order: { createdAt: 'ASC' },
          take: 12,
        });

    const careContext = AiService.resolveCareContext(
      this.careService,
      dto.careTopicCode,
    );
    const completion = await this.deepSeek.streamComplete(
      this.prompt.buildMessages(
        baby,
        content,
        history,
        contextExpired,
        careContext,
      ),
      {
        onDisplayUpdate: (displayText) => {
          if (displayText.trim()) {
            emit('delta', { displayText });
          }
        },
      },
    );

    const assistantMessage = await this.messageRepo.save(
      this.messageRepo.create({
        sessionId: session.id,
        role: AiMessageRole.ASSISTANT,
        content: AiService.buildAnswerSummary(completion.answer),
        structuredContent: completion.answer,
        safetyFlag: AiSafetyFlag.NORMAL,
        metadata: { model: completion.model },
      }),
    );
    await this.touchSession(session, now, false);

    emit('done', {
      sessionId: session.id,
      contextExpired,
      userMessage: AiService.toMessageView(userMessage),
      assistantMessage: AiService.toMessageView(assistantMessage),
    });
  }

  private async resolveBaby(userId: string, babyId?: string): Promise<Baby> {
    if (babyId) {
      return this.babyService.assertUserCanAccessBaby(babyId, userId);
    }
    return this.babyService.getDefaultBabyForUser(userId);
  }

  private async getOwnedSession(
    userId: string,
    sessionId: string,
  ): Promise<AiSession> {
    const session = await this.sessionRepo.findOne({
      where: { id: sessionId, userId, status: AiSessionStatus.ACTIVE },
    });
    if (!session) {
      throw new BusinessException(404, 'AI 会话不存在');
    }
    return session;
  }

  private async getSessionSummary(sessionId: string): Promise<string> {
    const latest = await this.messageRepo.findOne({
      where: { sessionId },
      order: { createdAt: 'DESC' },
    });
    return latest?.content ?? '还没有开始提问';
  }

  private async touchSession(
    session: AiSession,
    now: Date,
    cutContext: boolean,
  ): Promise<void> {
    session.lastMessageAt = now;
    session.contextExpiredAt = cutContext
      ? now
      : new Date(now.getTime() + CONTEXT_TTL_MS);
    await this.sessionRepo.save(session);
  }

  private static isContextExpired(session: AiSession, now: Date): boolean {
    return Boolean(
      session.contextExpiredAt && session.contextExpiredAt.getTime() <= now.getTime(),
    );
  }

  private static buildTitle(content: string): string {
    return content.length > 28 ? `${content.slice(0, 28)}...` : content;
  }

  private static buildAnswerSummary(answer: {
    disclaimer: string;
    sections?: Array<{ items?: string[] }>;
  }): string {
    const firstSectionItem = answer.sections
      ?.flatMap((section) => section.items ?? [])
      .find((item) => item.trim().length > 0);
    return firstSectionItem ?? answer.disclaimer;
  }

  private static toMessageView(message: AiMessage): AiMessageView {
    return {
      id: message.id,
      role: message.role,
      content: message.content,
      structuredContent: message.structuredContent,
      safetyFlag: message.safetyFlag,
      createdAt: message.createdAt,
    };
  }

  private static resolveCareContext(
    careService: CareService,
    careTopicCode?: string,
  ): string | undefined {
    if (!careTopicCode?.trim()) {
      return undefined;
    }
    try {
      return careService.getAiContext(careTopicCode.trim());
    } catch {
      return undefined;
    }
  }
}
