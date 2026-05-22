/**
 * AI 流式展示文本工具。
 *
 * DeepSeek 在 json_object 模式下会逐 token 输出 JSON，前端不适合直接展示原始 JSON。
 * 这里从「可能尚未闭合」的 JSON 片段中提取已完成的字段，拼成可读的流式文本。
 */
import { FivePartAnswer } from '../interfaces/five-part-answer.interface';
import {
  AiAnswerSection,
  AiStructuredAnswer,
} from '../interfaces/five-part-answer.interface';

const LEGACY_STREAM_SECTIONS: Array<{
  field: keyof FivePartAnswer;
  title: string;
}> = [
  { field: 'possibleReasons', title: '可能原因' },
  { field: 'suggestedActions', title: '建议做' },
  { field: 'avoidActions', title: '不建议做' },
  { field: 'dangerSignals', title: '危险信号' },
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
 * 从可能未闭合的 sections JSON 数组中提取已完整生成的分段。
 */
export function extractPartialSections(raw: string): AiAnswerSection[] {
  const sections: AiAnswerSection[] = [];
  const sectionPattern =
    /"key"\s*:\s*"((?:\\.|[^"\\])*)"\s*,\s*"title"\s*:\s*"((?:\\.|[^"\\])*)"[\s\S]*?"items"\s*:\s*\[([\s\S]*?)\]/g;
  let match: RegExpExecArray | null = sectionPattern.exec(raw);

  while (match) {
    const key = safeParseJsonString(match[1]) || `section-${sections.length + 1}`;
    const title = safeParseJsonString(match[2]);
    const items = extractStringsFromArrayFragment(match[3]);
    const block = match[0];
    const level = /"level"\s*:\s*"warning"/.test(block)
      ? 'warning'
      : 'normal';

    if (title && items.length > 0) {
      sections.push({ key, title, items, level });
    }

    match = sectionPattern.exec(raw);
  }

  return sections;
}

/**
 * 尝试从原始 JSON 文本构建部分五段式结构。
 */
export function extractPartialStructuredAnswer(
  raw: string,
): Partial<AiStructuredAnswer> {
  try {
    const parsed = JSON.parse(raw) as Partial<AiStructuredAnswer>;
    if (Array.isArray(parsed.sections)) {
      return parsed;
    }
  } catch {
    // 继续尝试从片段里提取已完成的内容。
  }

  return {
    disclaimer: extractJsonStringField(raw, 'disclaimer'),
    sections: extractPartialSections(raw),
    followUps: extractJsonStringArrayField(raw, 'followUps'),
  };
}

/**
 * 将五段式结构格式化为适合流式展示的纯文本。
 */
export function formatStructuredDisplayText(
  answer: Partial<AiStructuredAnswer>,
): string {
  const sections: string[] = [];

  if (answer.disclaimer?.trim()) {
    sections.push(answer.disclaimer.trim());
  }

  if (Array.isArray(answer.sections) && answer.sections.length > 0) {
    answer.sections.forEach((section) => {
      if (!Array.isArray(section.items) || section.items.length === 0) {
        return;
      }

      const body = section.items.map((item) => `• ${item}`).join('\n');
      sections.push(`${section.title}\n${body}`);
    });
    return sections.join('\n\n');
  }

  return sections.join('\n\n');
}

/**
 * 兼容旧五段式 JSON 的流式展示，避免历史或回退格式无法预览。
 */
export function formatLegacyFivePartDisplayText(rawJson: string): string {
  const answer: Partial<FivePartAnswer> = {
    disclaimer: extractJsonStringField(rawJson, 'disclaimer'),
    possibleReasons: extractJsonStringArrayField(rawJson, 'possibleReasons'),
    suggestedActions: extractJsonStringArrayField(rawJson, 'suggestedActions'),
    avoidActions: extractJsonStringArrayField(rawJson, 'avoidActions'),
    dangerSignals: extractJsonStringArrayField(rawJson, 'dangerSignals'),
    sources: extractJsonStringArrayField(rawJson, 'sources'),
    followUps: extractJsonStringArrayField(rawJson, 'followUps'),
  };
  const sections: string[] = [];

  if (answer.disclaimer?.trim()) {
    sections.push(answer.disclaimer.trim());
  }

  for (const section of LEGACY_STREAM_SECTIONS) {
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
  const partialStructuredAnswer = extractPartialStructuredAnswer(rawJson);
  const structuredText = formatStructuredDisplayText(partialStructuredAnswer);
  if (partialStructuredAnswer.sections && partialStructuredAnswer.sections.length > 0) {
    return structuredText;
  }

  if (rawJson.includes('"sections"')) {
    return structuredText;
  }

  return formatLegacyFivePartDisplayText(rawJson) || structuredText;
}

function safeParseJsonString(value: string | undefined): string {
  if (!value) {
    return '';
  }
  try {
    return JSON.parse(`"${value}"`) as string;
  } catch {
    return '';
  }
}

function extractStringsFromArrayFragment(fragment: string | undefined): string[] {
  if (!fragment) {
    return [];
  }

  const items: string[] = [];
  const itemPattern = /"((?:\\.|[^"\\])*)"/g;
  let match: RegExpExecArray | null = itemPattern.exec(fragment);

  while (match) {
    const item = safeParseJsonString(match[1]).trim();
    if (item) {
      items.push(item);
    }
    match = itemPattern.exec(fragment);
  }

  return items;
}
