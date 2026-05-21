import { ConfigService } from '@nestjs/config';
import { AiSafetyService } from './ai-safety.service';

describe('AiSafetyService', () => {
  const service = new AiSafetyService({
    get: (_key: string, defaultValue: string) => defaultValue,
  } as ConfigService);

  it('命中育儿期紧急词时返回 emergency 响应', () => {
    const result = service.check('宝宝突然抽搐，而且口唇发紫怎么办？');

    expect(result.emergency).toBe(true);
    expect(result.response?.flag).toBe('emergency');
    expect(result.response?.phone).toBe('120');
    expect(result.matchedKeywords).toContain('抽搐');
    expect(result.matchedKeywords).toContain('口唇发紫');
  });

  it('支持去除空格后的临近匹配', () => {
    const result = service.check('宝宝拒奶超 8 小时了');

    expect(result.emergency).toBe(true);
    expect(result.matchedKeywords).toContain('拒奶超8小时');
  });

  it('普通育儿问题不触发 emergency', () => {
    const result = service.check('宝宝第 8 周总是吐奶怎么办？');

    expect(result.emergency).toBe(false);
    expect(result.matchedKeywords).toEqual([]);
  });
});
