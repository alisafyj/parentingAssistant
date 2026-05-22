import {
  buildStreamingDisplayText,
  extractJsonStringArrayField,
  extractJsonStringField,
  extractPartialSections,
} from './ai-stream-display.util';

describe('ai-stream-display.util', () => {
  it('从不完整 JSON 中提取 disclaimer', () => {
    const raw =
      '{"disclaimer":"以下为育儿科普参考，不能替代医生诊断。","possibleReasons":["可能与';

    expect(extractJsonStringField(raw, 'disclaimer')).toContain('不能替代医生诊断');
    expect(extractJsonStringArrayField(raw, 'possibleReasons')).toEqual([]);
  });

  it('从不完整 JSON 中提取已完成数组项', () => {
    const raw =
      '{"disclaimer":"免责声明","sections":[{"key":"core","title":"核心结论","items":["结论一","结论二"]},{"key":"next","title":"判断要点","items":["判断';

    expect(buildStreamingDisplayText(raw)).toContain('免责声明');
    expect(buildStreamingDisplayText(raw)).toContain('核心结论');
    expect(buildStreamingDisplayText(raw)).toContain('结论一');
    expect(buildStreamingDisplayText(raw)).not.toContain('判断要点');
  });

  it('完整 JSON 可输出全部段落', () => {
    const raw = JSON.stringify({
      disclaimer: '以下为育儿科普参考，不能替代医生诊断。',
      answerType: 'advice',
      sections: [
        {
          key: 'coreConclusion',
          title: '核心结论',
          items: ['母乳喂养通常不需要给宝宝额外补钙'],
        },
        {
          key: 'suggestedActions',
          title: '建议做',
          items: ['AAP 建议优先保证维生素 D 摄入'],
        },
      ],
      followUps: ['需要记录吐奶频次吗？'],
    });

    const text = buildStreamingDisplayText(raw);
    expect(text).toContain('核心结论');
    expect(text).toContain('建议做');
    expect(text).toContain('AAP 建议优先保证维生素 D 摄入');
  });

  it('兼容旧五段式 JSON 流展示', () => {
    const raw =
      '{"disclaimer":"免责声明","possibleReasons":["原因一","原因二","原因';

    expect(extractJsonStringArrayField(raw, 'possibleReasons')).toEqual([
      '原因一',
      '原因二',
    ]);
    expect(buildStreamingDisplayText(raw)).toContain('可能原因');
  });

  it('提取完整 sections 片段', () => {
    const raw =
      '{"sections":[{"key":"core","title":"核心结论","items":["结论一"],"level":"normal"}]}';

    expect(extractPartialSections(raw)).toEqual([
      {
        key: 'core',
        title: '核心结论',
        items: ['结论一'],
        level: 'normal',
      },
    ]);
  });
});
