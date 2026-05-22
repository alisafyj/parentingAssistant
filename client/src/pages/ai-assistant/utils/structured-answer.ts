/**
 * AI 结构化回答兼容工具。
 *
 * 新回答使用通用 sections；旧历史消息里的五段式结构会在前端转换后展示。
 */
import type {
  AiAnswerSection,
  AiStructuredAnswer,
  FivePartAnswer,
} from '../../../api/ai'

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object')
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return []
  }
  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
}

export function isStructuredAnswer(value: unknown): value is AiStructuredAnswer {
  return Boolean(
    isRecord(value) &&
      typeof value.disclaimer === 'string' &&
      typeof value.answerType === 'string' &&
      Array.isArray(value.sections),
  )
}

export function isFivePartAnswer(value: unknown): value is FivePartAnswer {
  return Boolean(
    isRecord(value) &&
      'possibleReasons' in value &&
      'suggestedActions' in value,
  )
}

function buildLegacySection(
  key: string,
  title: string,
  items: string[],
  level: AiAnswerSection['level'] = 'normal',
): AiAnswerSection | null {
  if (items.length === 0) {
    return null
  }
  return { key, title, items, level }
}

export function normalizeStructuredAnswer(
  value: unknown,
): AiStructuredAnswer | null {
  if (isStructuredAnswer(value)) {
    return {
      disclaimer: value.disclaimer,
      answerType: value.answerType,
      sections: value.sections
        .map((section, index): AiAnswerSection | null => {
          const title = typeof section.title === 'string' ? section.title : ''
          const items = asStringArray(section.items)
          if (!title || items.length === 0) {
            return null
          }
          return {
            key: typeof section.key === 'string' && section.key ? section.key : `section-${index + 1}`,
            title,
            items,
            level: section.level === 'warning' ? 'warning' : 'normal',
          }
        })
        .filter((section): section is AiAnswerSection => Boolean(section)),
      followUps: asStringArray(value.followUps).slice(0, 2),
    }
  }

  if (!isFivePartAnswer(value)) {
    return null
  }

  const sections = [
    buildLegacySection('possibleReasons', '可能原因', value.possibleReasons),
    buildLegacySection('suggestedActions', '建议做', value.suggestedActions),
    buildLegacySection('avoidActions', '不建议做', value.avoidActions),
    buildLegacySection('dangerSignals', '危险信号', value.dangerSignals, 'warning'),
    buildLegacySection('sources', '权威来源', value.sources),
  ].filter((section): section is AiAnswerSection => Boolean(section))

  return {
    disclaimer: value.disclaimer,
    answerType: 'symptom',
    sections,
    followUps: value.followUps.slice(0, 2),
  }
}
