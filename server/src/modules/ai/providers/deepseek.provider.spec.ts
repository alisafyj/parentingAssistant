import { DeepSeekProvider } from './deepseek.provider';

describe('DeepSeekProvider', () => {
  it('解析 DeepSeek 返回的五段式 JSON', () => {
    const answer = DeepSeekProvider.parseAnswer(
      JSON.stringify({
        disclaimer: '以下为育儿科普参考，不能替代医生诊断。',
        possibleReasons: ['可能与吃奶节奏有关'],
        suggestedActions: ['AAP 建议观察精神状态'],
        avoidActions: ['不要自行用药'],
        dangerSignals: ['精神反应差需就医'],
        sources: ['AAP'],
        followUps: ['需要记录吐奶频次吗？', '如何拍嗝？', '第三个会被截断'],
      }),
    );

    expect(answer.possibleReasons).toEqual(['可能与吃奶节奏有关']);
    expect(answer.followUps).toEqual(['需要记录吐奶频次吗？', '如何拍嗝？']);
  });

  it('非法 JSON 使用合规兜底回答', () => {
    const answer = DeepSeekProvider.parseAnswer('这不是 JSON');

    expect(answer.disclaimer).toContain('不能替代医生诊断');
    expect(answer.suggestedActions[0]).toContain('循证医学认为');
    expect(answer.dangerSignals.length).toBeGreaterThan(0);
  });
});
