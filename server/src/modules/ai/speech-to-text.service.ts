/**
 * 语音转文字：调用 OpenAI 兼容 Whisper / 硅基流动 SenseVoice 接口。
 */
import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const ALLOWED_MIME = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/aac',
  'audio/wav',
  'audio/x-wav',
  'audio/mp4',
  'audio/m4a',
  'application/octet-stream',
]);

const MAX_BYTES = 4 * 1024 * 1024;

@Injectable()
export class SpeechToTextService {
  private readonly logger = new Logger(SpeechToTextService.name);

  constructor(private readonly config: ConfigService) {}

  async transcribe(file: Express.Multer.File): Promise<{ text: string }> {
    if (!file?.buffer?.length) {
      throw new BadRequestException('请上传语音文件');
    }
    if (file.size > MAX_BYTES) {
      throw new BadRequestException('语音文件不能超过 4MB');
    }

    const mime = (file.mimetype ?? 'application/octet-stream').toLowerCase();
    if (!ALLOWED_MIME.has(mime)) {
      throw new BadRequestException('不支持的语音格式');
    }

    const apiKey = this.config.get<string>('SPEECH_TO_TEXT_API_KEY')?.trim();
    if (!apiKey) {
      throw new ServiceUnavailableException(
        '语音识别服务未配置，请使用文字输入或在服务端设置 SPEECH_TO_TEXT_API_KEY',
      );
    }

    const baseUrl = (
      this.config.get<string>('SPEECH_TO_TEXT_BASE_URL') ??
      'https://api.siliconflow.cn/v1'
    ).replace(/\/$/, '');
    const model =
      this.config.get<string>('SPEECH_TO_TEXT_MODEL') ??
      'FunAudioLLM/SenseVoiceSmall';

    const contentType = mime === 'application/octet-stream' ? 'audio/mpeg' : mime;
    const form = new FormData();
    form.append(
      'file',
      new Blob([new Uint8Array(file.buffer)], { type: contentType }),
      SpeechToTextService.resolveFilename(file),
    );
    form.append('model', model);
    if (/whisper/i.test(model)) {
      form.append('language', 'zh');
    }

    try {
      const response = await fetch(`${baseUrl}/audio/transcriptions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: form,
        signal: AbortSignal.timeout(60000),
      });

      const raw = await response.text();
      let data: { text?: string; message?: string } | null = null;
      try {
        data = JSON.parse(raw) as { text?: string; message?: string };
      } catch {
        data = null;
      }

      if (!response.ok) {
        const detail = data?.message ?? raw.slice(0, 200);
        this.logger.warn(
          `语音转写上游失败 status=${response.status} detail=${detail}`,
        );
        throw new ServiceUnavailableException(
          '语音识别暂时不可用，请稍后重试或使用文字输入',
        );
      }

      const text = (data?.text ?? '').trim();
      if (!text) {
        throw new BadRequestException('未识别到有效内容，请重试');
      }

      return { text };
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof ServiceUnavailableException
      ) {
        throw error;
      }
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.warn(`语音转写失败: ${detail}`);
      throw new ServiceUnavailableException(
        '语音识别暂时不可用，请稍后重试或使用文字输入',
      );
    }
  }

  private static resolveFilename(file: Express.Multer.File): string {
    if (file.originalname?.trim()) {
      return file.originalname;
    }
    const mime = (file.mimetype ?? '').toLowerCase();
    if (mime.includes('aac')) {
      return 'voice.aac';
    }
    if (mime.includes('wav')) {
      return 'voice.wav';
    }
    return 'voice.mp3';
  }
}
