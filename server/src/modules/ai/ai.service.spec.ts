import { AiService } from './ai.service';
import { AiSafetyService } from './ai-safety.service';
import { AiPromptService } from './ai-prompt.service';
import { AiMessage } from './entities/ai-message.entity';
import { AiSession } from './entities/ai-session.entity';
import { AiMessageRole } from './enums/ai-message-role.enum';
import { AiSafetyFlag } from './enums/ai-safety-flag.enum';
import { AiSessionStatus } from './enums/ai-session-status.enum';

function createRepoMock<T extends { id?: string }>() {
  return {
    create: jest.fn((value: Partial<T>) => value as T),
    save: jest.fn(async (value: T) => ({
      ...value,
      id: value.id ?? 'generated-id',
      createdAt: new Date('2026-05-21T00:00:00Z'),
      updatedAt: new Date('2026-05-21T00:00:00Z'),
    })),
    findOne: jest.fn(),
    find: jest.fn(),
    findAndCount: jest.fn(),
  };
}

describe('AiService', () => {
  it('紧急词命中时不调用 DeepSeek，并保存 emergency 消息', async () => {
    const sessionRepo = createRepoMock<AiSession>();
    const messageRepo = createRepoMock<AiMessage>();
    const session = {
      id: 'session-id',
      userId: 'user-id',
      babyId: 'baby-id',
      title: '新对话',
      status: AiSessionStatus.ACTIVE,
    } as AiSession;
    sessionRepo.findOne.mockResolvedValue(session);
    const deepSeek = { complete: jest.fn() };
    const service = new AiService(
      {
        assertUserCanAccessBaby: jest.fn().mockResolvedValue({
          id: 'baby-id',
          name: '小周',
          birthDate: '2026-03-01',
        }),
      } as never,
      {
        getAiContext: jest.fn(),
      } as never,
      new AiSafetyService({
        get: (_key: string, defaultValue: string) => defaultValue,
      } as never),
      new AiPromptService(),
      deepSeek as never,
      sessionRepo as never,
      messageRepo as never,
    );

    const result = (await service.sendMessage('user-id', 'session-id', {
      content: '宝宝抽搐怎么办？',
    })) as any;

    expect(deepSeek.complete).not.toHaveBeenCalled();
    expect(result.emergency?.flag).toBe('emergency');
    expect(messageRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        role: AiMessageRole.ASSISTANT,
        safetyFlag: AiSafetyFlag.EMERGENCY,
      }),
    );
  });

  it('普通问题调用 DeepSeek 并返回通用结构化回答', async () => {
    const sessionRepo = createRepoMock<AiSession>();
    const messageRepo = createRepoMock<AiMessage>();
    const session = {
      id: 'session-id',
      userId: 'user-id',
      babyId: 'baby-id',
      title: '新对话',
      status: AiSessionStatus.ACTIVE,
    } as AiSession;
    sessionRepo.findOne.mockResolvedValue(session);
    messageRepo.find.mockResolvedValue([]);
    const deepSeek = {
      complete: jest.fn().mockResolvedValue({
        answer: {
          disclaimer: '以下为育儿科普参考，不能替代医生诊断。',
          answerType: 'advice',
          sections: [
            {
              key: 'coreConclusion',
              title: '核心结论',
              items: ['通常不需要额外补钙'],
            },
            {
              key: 'medicalSignals',
              title: '何时咨询医生',
              items: ['生长曲线异常时咨询医生'],
              level: 'warning',
            },
          ],
          followUps: ['追问'],
        },
        rawContent: '{}',
        model: 'deepseek-chat',
      }),
    };
    const service = new AiService(
      {
        assertUserCanAccessBaby: jest.fn().mockResolvedValue({
          id: 'baby-id',
          name: '小周',
          birthDate: '2026-03-01',
        }),
      } as never,
      {
        getAiContext: jest.fn(),
      } as never,
      new AiSafetyService({
        get: (_key: string, defaultValue: string) => defaultValue,
      } as never),
      new AiPromptService(),
      deepSeek as never,
      sessionRepo as never,
      messageRepo as never,
    );

    const result = (await service.sendMessage('user-id', 'session-id', {
      content: '宝宝总是吐奶怎么办？',
    })) as any;

    expect(deepSeek.complete).toHaveBeenCalledTimes(1);
    expect(result.assistantMessage.structuredContent).toEqual(
      expect.objectContaining({
        answerType: 'advice',
        sections: expect.arrayContaining([
          expect.objectContaining({
            title: '核心结论',
            items: ['通常不需要额外补钙'],
          }),
        ]),
        followUps: ['追问'],
      }),
    );
  });
});
