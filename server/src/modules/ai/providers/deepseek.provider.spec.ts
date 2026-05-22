import { DeepSeekProvider } from './deepseek.provider';

describe('DeepSeekProvider', () => {
  it('解析 DeepSeek 返回的通用 sections JSON', () => {
    const answer = DeepSeekProvider.parseAnswer(
      JSON.stringify({
        disclaimer: '以下为育儿科普参考，不能替代医生诊断。',
        answerType: 'advice',
        sections: [
          {
            key: 'coreConclusion',
            title: '核心结论',
            items: ['通常不需要给纯母乳宝宝额外补钙'],
          },
          {
            key: 'medicalSignals',
            title: '何时咨询医生',
            items: ['如生长曲线异常，请咨询儿科医生'],
            level: 'warning',
          },
        ],
        followUps: ['需要记录吐奶频次吗？', '如何拍嗝？', '第三个会被截断'],
      }),
    );

    expect(answer.answerType).toBe('advice');
    expect(answer.sections[0]).toEqual(
      expect.objectContaining({
        title: '核心结论',
        items: ['通常不需要给纯母乳宝宝额外补钙'],
      }),
    );
    expect(answer.followUps).toEqual(['需要记录吐奶频次吗？', '如何拍嗝？']);
  });

  it('兼容旧五段式 JSON 并转换为通用 sections', () => {
    const answer = DeepSeekProvider.parseAnswer(
      JSON.stringify({
        disclaimer: '以下为育儿科普参考，不能替代医生诊断。',
        possibleReasons: ['可能与吃奶节奏有关'],
        suggestedActions: ['AAP 建议观察精神状态'],
        avoidActions: ['不要自行用药'],
        dangerSignals: ['精神反应差需就医'],
        sources: ['AAP'],
        followUps: ['需要记录吐奶频次吗？'],
      }),
    );

    expect(answer.answerType).toBe('symptom');
    expect(answer.sections).toContainEqual(
      expect.objectContaining({
        title: '可能原因',
        items: ['可能与吃奶节奏有关'],
      }),
    );
  });

  it('非法 JSON 使用合规兜底回答', () => {
    const answer = DeepSeekProvider.parseAnswer('这不是 JSON');

    expect(answer.disclaimer).toContain('不能替代医生诊断');
    expect(answer.sections).toContainEqual(
      expect.objectContaining({
        title: '建议做',
      }),
    );
    expect(answer.sections.some((section) => section.level === 'warning')).toBe(true);
  });
});
