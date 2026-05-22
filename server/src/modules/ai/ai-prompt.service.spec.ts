import { AiPromptService, DISCLAIMER } from './ai-prompt.service';
import { AiMessage } from './entities/ai-message.entity';
import { AiMessageRole } from './enums/ai-message-role.enum';

describe('AiPromptService', () => {
  const service = new AiPromptService();

  it('构造包含通用 sections JSON 约束和宝宝上下文的系统 Prompt', () => {
    const messages = service.buildMessages(
      {
        id: 'baby-id',
        name: '小周',
        birthDate: '2026-03-21',
      } as never,
      '宝宝吐奶怎么办？',
      [],
      false,
    );

    expect(messages[0].role).toBe('system');
    expect(messages[0].content).toContain(DISCLAIMER);
    expect(messages[0].content).toContain('严格 JSON');
    expect(messages[0].content).toContain('answerType');
    expect(messages[0].content).toContain('sections');
    expect(messages[0].content).toContain('禁止把所有问题都套成“可能原因”');
    expect(messages[0].content).toContain('小名 小周');
    expect(messages.at(-1)).toEqual({
      role: 'user',
      content: '宝宝吐奶怎么办？',
    });
  });

  it('上下文过期时仍保留用户本次问题但提示不依赖旧消息', () => {
    const history = [
      {
        role: AiMessageRole.USER,
        content: '上一条问题',
      },
    ] as AiMessage[];

    const messages = service.buildMessages(
      { name: '小周' } as never,
      '新的问题',
      history,
      true,
    );

    expect(messages[0].content).toContain('超过 24 小时');
    expect(messages).toContainEqual({ role: 'user', content: '上一条问题' });
    expect(messages).toContainEqual({ role: 'user', content: '新的问题' });
  });
});
