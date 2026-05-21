import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EmergencyResponse } from './interfaces/five-part-answer.interface';

export interface AiSafetyCheckResult {
  emergency: boolean;
  matchedKeywords: string[];
  response?: EmergencyResponse;
}

/**
 * AI 安全围栏服务。
 *
 * 该服务是后端最终兜底，命中后必须阻断 DeepSeek 调用。
 */
@Injectable()
export class AiSafetyService {
  private readonly emergencyPhone: string;

  private readonly babyEmergencyKeywords = [
    '抽搐',
    '惊厥',
    '呼吸困难',
    '口唇发紫',
    '无意识',
    '昏迷',
    '高热不退',
    '便血',
    '频繁喷射性呕吐',
    '喷射性呕吐',
    '拒奶超8小时',
    '拒奶超 8 小时',
    '脱水明显',
    '呛奶窒息',
    '坠落',
    '烫伤',
    '误吞异物',
  ];

  private readonly pregnancyEmergencyKeywords = [
    '严重腹痛',
    '规律宫缩',
    '大量出血',
    '破水',
    '胎动骤减',
    '严重头痛',
    '视力模糊',
  ];

  constructor(config: ConfigService) {
    this.emergencyPhone = config.get<string>('AI_EMERGENCY_PHONE', '120');
  }

  check(content: string): AiSafetyCheckResult {
    const normalized = AiSafetyService.normalize(content);
    const keywords = [
      ...this.babyEmergencyKeywords,
      ...this.pregnancyEmergencyKeywords,
    ];
    const matched = keywords.filter((keyword) =>
      normalized.includes(AiSafetyService.normalize(keyword)),
    );

    if (matched.length === 0) {
      return { emergency: false, matchedKeywords: [] };
    }

    return {
      emergency: true,
      matchedKeywords: matched,
      response: {
        flag: 'emergency',
        message: '请立即就医，点击查看详细说明',
        phone: this.emergencyPhone,
        matchedKeywords: matched,
      },
    };
  }

  private static normalize(value: string): string {
    return value.replace(/\s+/g, '').toLowerCase();
  }
}
