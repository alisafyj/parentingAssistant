import { HttpService } from '@nestjs/axios';
import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { buildStreamingDisplayText } from '../utils/ai-stream-display.util';
import { DeepSeekChatMessage, DeepSeekCompletionResult } from '../interfaces/deepseek-message.interface';
import { FivePartAnswer } from '../interfaces/five-part-answer.interface';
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

  static parseAnswer(rawContent: string): FivePartAnswer {
    try {
      const parsed = JSON.parse(rawContent) as Partial<FivePartAnswer>;
      return DeepSeekProvider.normalizeAnswer(parsed);
    } catch {
      return DeepSeekProvider.fallbackAnswer();
    }
  }

  private static normalizeAnswer(value: Partial<FivePartAnswer>): FivePartAnswer {
    return {
      disclaimer: value.disclaimer || DISCLAIMER,
      possibleReasons: DeepSeekProvider.asStringArray(value.possibleReasons),
      suggestedActions: DeepSeekProvider.asStringArray(value.suggestedActions),
      avoidActions: DeepSeekProvider.asStringArray(value.avoidActions),
      dangerSignals: DeepSeekProvider.asStringArray(value.dangerSignals),
      sources: DeepSeekProvider.asStringArray(value.sources),
      followUps: DeepSeekProvider.asStringArray(value.followUps).slice(0, 2),
    };
  }

  private static asStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) {
      return [];
    }
    return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  }

  private static fallbackAnswer(): FivePartAnswer {
    return {
      disclaimer: DISCLAIMER,
      possibleReasons: ['这个问题需要结合宝宝月龄、持续时间和伴随表现综合判断。'],
      suggestedActions: ['循证医学认为，可以先记录症状出现的时间、频次和诱因，便于后续咨询儿科医生。'],
      avoidActions: ['不要仅凭单一表现自行判断疾病，也不要自行使用药物。'],
      dangerSignals: ['如出现呼吸困难、精神反应差、持续高热、便血等危险信号，请及时就医。'],
      sources: ['AAP 育儿科普原则', '世界卫生组织儿童健康科普原则'],
      followUps: ['需要我帮你整理观察记录吗？'],
    };
  }
}
