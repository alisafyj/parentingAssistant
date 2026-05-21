import {
  buildStreamingDisplayText,
  extractJsonStringArrayField,
  extractJsonStringField,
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
      '{"disclaimer":"免责声明","possibleReasons":["原因一","原因二","原因';

    expect(buildStreamingDisplayText(raw)).toContain('免责声明');
    expect(buildStreamingDisplayText(raw)).toContain('原因一');
    expect(buildStreamingDisplayText(raw)).toContain('原因二');
    expect(buildStreamingDisplayText(raw)).not.toContain('原因三');
  });

  it('完整 JSON 可输出全部段落', () => {
    const raw = JSON.stringify({
      disclaimer: '以下为育儿科普参考，不能替代医生诊断。',
      possibleReasons: ['可能与吃奶量有关'],
      suggestedActions: ['AAP 建议少量多次喂养'],
      avoidActions: ['不要自行用药'],
      dangerSignals: ['精神反应差需就医'],
      sources: ['AAP'],
      followUps: ['需要记录吐奶频次吗？'],
    });

    const text = buildStreamingDisplayText(raw);
    expect(text).toContain('可能原因');
    expect(text).toContain('建议做');
    expect(text).toContain('AAP 建议少量多次喂养');
  });
});
