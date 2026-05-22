import { HttpService } from '@nestjs/axios';
import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { buildStreamingDisplayText } from '../utils/ai-stream-display.util';
import { DeepSeekChatMessage, DeepSeekCompletionResult } from '../interfaces/deepseek-message.interface';
import {
  AiAnswerSection,
  AiAnswerType,
  AiStructuredAnswer,
  FivePartAnswer,
} from '../interfaces/five-part-answer.interface';
import { DISCLAIMER } from '../ai-prompt.service';

interface DeepSeekChoice {
  message?: {
    content?: string;
  };
  delta?: {
    content?: string;
  };
}

interface DeepSeekResponse {
  choices?: DeepSeekChoice[];
  model?: string;
}

export interface DeepSeekStreamOptions {
  onDisplayUpdate: (displayText: string) => void;
}

/**
 * DeepSeek 服务端封装。
 *
 * API Key 只从服务端环境变量读取，日志中不得输出 Key 或完整用户问题。
 */
@Injectable()
export class DeepSeekProvider {
  private readonly logger = new Logger(DeepSeekProvider.name);

  constructor(
    private readonly http: HttpService,
    private readonly config: ConfigService,
  ) {}

  async complete(messages: DeepSeekChatMessage[]): Promise<DeepSeekCompletionResult> {
    const apiKey = this.config.get<string>('DEEPSEEK_API_KEY');
    if (!apiKey?.trim()) {
      throw new ServiceUnavailableException('AI 服务暂未配置');
    }

    const baseUrl = this.config.get<string>(
      'DEEPSEEK_BASE_URL',
      'https://api.deepseek.com',
    );
    const model = this.config.get<string>('DEEPSEEK_MODEL', 'deepseek-chat');

    try {
      const response = await firstValueFrom(
        this.http.post<DeepSeekResponse>(
          `${baseUrl.replace(/\/$/, '')}/chat/completions`,
          {
            model,
            messages,
            temperature: 0.2,
            response_format: { type: 'json_object' },
          },
          {
            timeout: 20000,
            headers: {
              Authorization: `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
            },
          },
        ),
      );

      const rawContent = response.data.choices?.[0]?.message?.content ?? '';
      return {
        answer: DeepSeekProvider.parseAnswer(rawContent),
        rawContent,
        model: response.data.model ?? model,
      };
    } catch (error) {
      this.logger.error('DeepSeek 调用失败', error instanceof Error ? error.stack : undefined);
      throw new ServiceUnavailableException('AI 服务暂时不可用，请稍后再试');
    }
  }

  /**
   * 流式调用 DeepSeek，并在 JSON 生成过程中持续推送可读展示文本。
   */
  async streamComplete(
    messages: DeepSeekChatMessage[],
    options: DeepSeekStreamOptions,
  ): Promise<DeepSeekCompletionResult> {
    const apiKey = this.config.get<string>('DEEPSEEK_API_KEY');
    if (!apiKey?.trim()) {
      throw new ServiceUnavailableException('AI 服务暂未配置');
    }

    const baseUrl = this.config.get<string>(
      'DEEPSEEK_BASE_URL',
      'https://api.deepseek.com',
    );
    const model = this.config.get<string>('DEEPSEEK_MODEL', 'deepseek-chat');
    let rawContent = '';
    let lastDisplayText = '';
    let resolvedModel = model;

    try {
      const response = await firstValueFrom(
        this.http.post<NodeJS.ReadableStream>(
          `${baseUrl.replace(/\/$/, '')}/chat/completions`,
          {
            model,
            messages,
            temperature: 0.2,
            stream: true,
            response_format: { type: 'json_object' },
          },
          {
            timeout: 60000,
            responseType: 'stream',
            headers: {
              Authorization: `Bearer ${apiKey.trim()}`,
              'Content-Type': 'application/json',
              Accept: 'text/event-stream',
            },
          },
        ),
      );

      await new Promise<void>((resolve, reject) => {
        let buffer = '';

        response.data.on('data', (chunk: Buffer) => {
          buffer += chunk.toString('utf8');
          const segments = buffer.split('\n');
          buffer = segments.pop() ?? '';

          for (const segment of segments) {
            const line = segment.trim();
            if (!line.startsWith('data:')) {
              continue;
            }

            const payload = line.replace(/^data:\s*/, '');
            if (!payload || payload === '[DONE]') {
              continue;
            }

            try {
              const parsed = JSON.parse(payload) as DeepSeekResponse;
              resolvedModel = parsed.model ?? resolvedModel;
              const delta = parsed.choices?.[0]?.delta?.content ?? '';
              if (!delta) {
                continue;
              }

              rawContent += delta;
              const displayText = buildStreamingDisplayText(rawContent);
              if (displayText !== lastDisplayText) {
                lastDisplayText = displayText;
                options.onDisplayUpdate(displayText);
              }
            } catch {
              // 忽略单个 SSE 片段解析失败，等待后续补全。
            }
          }
        });

        response.data.on('end', () => resolve());
        response.data.on('error', (error: Error) => reject(error));
      });

      return {
        answer: DeepSeekProvider.parseAnswer(rawContent),
        rawContent,
        model: resolvedModel,
      };
    } catch (error) {
      this.logger.error(
        'DeepSeek 流式调用失败',
        error instanceof Error ? error.stack : undefined,
      );
      throw new ServiceUnavailableException('AI 服务暂时不可用，请稍后再试');
    }
  }

  static parseAnswer(rawContent: string): AiStructuredAnswer {
    try {
      const parsed = JSON.parse(rawContent) as
        | Partial<AiStructuredAnswer>
        | Partial<FivePartAnswer>;
      return DeepSeekProvider.normalizeAnswer(parsed);
    } catch {
      return DeepSeekProvider.fallbackAnswer();
    }
  }

  private static normalizeAnswer(
    value: Partial<AiStructuredAnswer> | Partial<FivePartAnswer>,
  ): AiStructuredAnswer {
    if ('sections' in value && Array.isArray(value.sections)) {
      const sections = DeepSeekProvider.normalizeSections(value.sections);
      return {
        disclaimer: value.disclaimer || DISCLAIMER,
        answerType: DeepSeekProvider.normalizeAnswerType(value.answerType),
        sections: sections.length > 0
          ? sections
          : DeepSeekProvider.fallbackAnswer().sections,
        followUps: DeepSeekProvider.asStringArray(value.followUps).slice(0, 2),
      };
    }

    return DeepSeekProvider.fromFivePartAnswer(value as Partial<FivePartAnswer>);
  }

  private static fromFivePartAnswer(
    value: Partial<FivePartAnswer>,
  ): AiStructuredAnswer {
    const sections: AiAnswerSection[] = [
      {
        key: 'possibleReasons',
        title: '可能原因',
        items: DeepSeekProvider.asStringArray(value.possibleReasons),
      },
      {
        key: 'suggestedActions',
        title: '建议做',
        items: DeepSeekProvider.asStringArray(value.suggestedActions),
      },
      {
        key: 'avoidActions',
        title: '不建议做',
        items: DeepSeekProvider.asStringArray(value.avoidActions),
      },
      {
        key: 'dangerSignals',
        title: '危险信号',
        items: DeepSeekProvider.asStringArray(value.dangerSignals),
        level: 'warning' as const,
      },
      {
        key: 'sources',
        title: '权威来源',
        items: DeepSeekProvider.asStringArray(value.sources),
      },
    ].filter((section) => section.items.length > 0);

    return {
      disclaimer: value.disclaimer || DISCLAIMER,
      answerType: 'symptom',
      sections: sections.length > 0
        ? sections
        : DeepSeekProvider.fallbackAnswer().sections,
      followUps: DeepSeekProvider.asStringArray(value.followUps).slice(0, 2),
    };
  }

  private static normalizeSections(value: unknown): AiAnswerSection[] {
    if (!Array.isArray(value)) {
      return [];
    }

    return value
      .map((section, index): AiAnswerSection | null => {
        if (!section || typeof section !== 'object') {
          return null;
        }

        const candidate = section as Partial<AiAnswerSection>;
        const title = typeof candidate.title === 'string'
          ? candidate.title.trim()
          : '';
        const items = DeepSeekProvider.asStringArray(candidate.items);
        if (!title || items.length === 0) {
          return null;
        }

        return {
          key: typeof candidate.key === 'string' && candidate.key.trim()
            ? candidate.key.trim()
            : `section-${index + 1}`,
          title,
          items,
          level: candidate.level === 'warning' ? 'warning' : 'normal',
        };
      })
      .filter((section): section is AiAnswerSection => Boolean(section));
  }

  private static normalizeAnswerType(value: unknown): AiAnswerType {
    return value === 'symptom' ||
      value === 'advice' ||
      value === 'howto' ||
      value === 'knowledge'
      ? value
      : 'knowledge';
  }

  private static asStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) {
      return [];
    }
    return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  }

  private static fallbackAnswer(): AiStructuredAnswer {
    return {
      disclaimer: DISCLAIMER,
      answerType: 'knowledge',
      sections: [
        {
          key: 'coreConclusion',
          title: '核心结论',
          items: ['这个问题需要结合宝宝月龄、持续时间和伴随表现综合判断。'],
        },
        {
          key: 'suggestedActions',
          title: '建议做',
          items: [
            '循证医学认为，可以先记录相关表现的时间、频次和诱因，便于后续咨询儿科医生。',
          ],
        },
        {
          key: 'avoidActions',
          title: '不建议做',
          items: ['不要仅凭单一表现自行判断疾病，也不要自行使用药物。'],
        },
        {
          key: 'medicalSignals',
          title: '何时咨询医生',
          items: [
            '如出现呼吸困难、精神反应差、持续高热、便血等危险信号，请及时就医。',
          ],
          level: 'warning',
        },
        {
          key: 'sources',
          title: '权威来源',
          items: ['AAP 育儿科普原则', '世界卫生组织儿童健康科普原则'],
        },
      ],
      followUps: ['需要我帮你整理观察记录吗？'],
    };
  }
}
