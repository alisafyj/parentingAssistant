/**
 * AI 流式展示文本工具。
 *
 * DeepSeek 在 json_object 模式下会逐 token 输出 JSON，前端不适合直接展示原始 JSON。
 * 这里从「可能尚未闭合」的 JSON 片段中提取已完成的字段，拼成可读的流式文本。
 */
import { FivePartAnswer } from '../interfaces/five-part-answer.interface';

const STREAM_SECTIONS: Array<{
  field: keyof FivePartAnswer;
  title: string;
  danger?: boolean;
}> = [
  { field: 'possibleReasons', title: '可能原因' },
  { field: 'suggestedActions', title: '建议做' },
  { field: 'avoidActions', title: '不建议做' },
  { field: 'dangerSignals', title: '危险信号', danger: true },
  { field: 'sources', title: '权威来源' },
];

/**
 * 从可能未闭合的 JSON 文本中提取字符串字段。
 */
export function extractJsonStringField(
  raw: string,
  field: string,
): string | undefined {
  const pattern = new RegExp(`"${field}"\\s*:\\s*"((?:\\\\.|[^"\\\\])*)`);
  const match = raw.match(pattern);
  if (!match?.[1]) {
    return undefined;
  }

  try {
    return JSON.parse(`"${match[1]}"`) as string;
  } catch {
    return undefined;
  }
}

/**
 * 从可能未闭合的 JSON 数组中提取已完成的中文字符串项。
 */
export function extractJsonStringArrayField(
  raw: string,
  field: string,
): string[] {
  const fieldPattern = new RegExp(`"${field}"\\s*:\\s*\\[`);
  const match = fieldPattern.exec(raw);
  if (!match?.index && match?.index !== 0) {
    return [];
  }

  const slice = raw.slice(match.index + match[0].length);
  const items: string[] = [];
  const itemPattern = /"((?:\\.|[^"\\])*)"/g;
  let itemMatch: RegExpExecArray | null = itemPattern.exec(slice);

  while (itemMatch) {
    try {
      const value = JSON.parse(`"${itemMatch[1]}"`) as string;
      if (value.trim()) {
        items.push(value.trim());
      }
    } catch {
      // 忽略尚未闭合的字符串片段。
    }
    itemMatch = itemPattern.exec(slice);
  }

  return items;
}

/**
 * 尝试从原始 JSON 文本构建部分五段式结构。
 */
export function extractPartialFivePartAnswer(
  raw: string,
): Partial<FivePartAnswer> {
  try {
    return JSON.parse(raw) as Partial<FivePartAnswer>;
  } catch {
    return {
      disclaimer: extractJsonStringField(raw, 'disclaimer'),
      possibleReasons: extractJsonStringArrayField(raw, 'possibleReasons'),
      suggestedActions: extractJsonStringArrayField(raw, 'suggestedActions'),
      avoidActions: extractJsonStringArrayField(raw, 'avoidActions'),
      dangerSignals: extractJsonStringArrayField(raw, 'dangerSignals'),
      sources: extractJsonStringArrayField(raw, 'sources'),
      followUps: extractJsonStringArrayField(raw, 'followUps'),
    };
  }
}

/**
 * 将五段式结构格式化为适合流式展示的纯文本。
 */
export function formatFivePartDisplayText(
  answer: Partial<FivePartAnswer>,
): string {
  const sections: string[] = [];

  if (answer.disclaimer?.trim()) {
    sections.push(answer.disclaimer.trim());
  }

  for (const section of STREAM_SECTIONS) {
    const items = answer[section.field];
    if (!Array.isArray(items) || items.length === 0) {
      continue;
    }

    const body = items.map((item) => `• ${item}`).join('\n');
    sections.push(`${section.title}\n${body}`);
  }

  return sections.join('\n\n');
}

/**
 * 根据 DeepSeek 原始 JSON 流构建当前应展示的文本。
 */
export function buildStreamingDisplayText(rawJson: string): string {
  return formatFivePartDisplayText(extractPartialFivePartAnswer(rawJson));
}
