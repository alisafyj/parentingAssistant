import { Injectable } from '@nestjs/common';
import {
  buildDueAgeLabel,
  computeDueDateStatus,
} from '../../common/utils/due-date.util';
import { computeWeekAge } from '../../common/utils/week-age.util';
import { Baby } from '../baby/entities/baby.entity';
import { resolveBabyProfileMode } from '../baby/baby-profile.util';
import { BabyProfileMode } from '../baby/enums/baby-profile-mode.enum';
import { buildAgeLabel } from '../growth/utils/growth-date.util';
import { AiMessageRole } from './enums/ai-message-role.enum';
import { AiMessage } from './entities/ai-message.entity';
import { DeepSeekChatMessage } from './interfaces/deepseek-message.interface';

const DISCLAIMER = '以下为育儿科普参考，不能替代医生诊断。';

/**
 * AI Prompt 构造服务。
 *
 * 将产品合规约束集中在服务端，保证不同入口发送的问题都遵守同一套回答格式。
 */
@Injectable()
export class AiPromptService {
  buildMessages(
    baby: Baby,
    question: string,
    history: AiMessage[],
    contextExpired: boolean,
    careTopicContext?: string,
  ): DeepSeekChatMessage[] {
    const systemPrompt = [
      '你是“小周育儿”的循证育儿科普助手，只服务 0-1 岁宝宝家庭。',
      '严守健康科普定位，不输出诊断结论，不替代医生。',
      `每次回答必须以免责声明开头：${DISCLAIMER}`,
      '输出必须是严格 JSON，不要使用 Markdown 代码块。',
      'JSON 字段必须包含 disclaimer、answerType、sections、followUps。',
      'answerType 只能是 symptom、advice、howto、knowledge 之一：症状异常选 symptom，是否需要/是否可以/建议咨询选 advice，步骤方法选 howto，知识科普选 knowledge。',
      'sections 必须是数组，每项包含 key、title、items、level；items 必须是字符串数组，level 只能是 normal 或 warning。',
      '根据用户意图灵活设置 sections 标题，禁止把所有问题都套成“可能原因”。例如 advice 可用“核心结论”“判断要点”“建议做”“不建议做”“何时咨询医生”“权威来源”；symptom 可用“可能原因”“建议做”“不建议做”“危险信号”“权威来源”。',
      'sections 至少包含一个建议类分段、一个风险/就医提示分段、一个权威来源分段。',
      '所有涉及用药、疾病处理的建议，必须以“AAP 建议”或“循证医学认为”等归因式表述开头。',
      '风险/危险信号/何时咨询医生分段必须将 level 设为 warning，并提醒及时就医或咨询医生，但不要替用户做诊断。',
      'followUps 给出 1-2 个简短追问按钮文本。',
      '涉及宝宝当前周龄、月龄或「结合周龄」类问题时，必须使用下方「宝宝信息」中服务端给出的周龄数据原样表述，禁止自行换算、猜测月龄，禁止用预产期与出生日期的间隔推算年龄。',
      AiPromptService.buildBabyContextLine(baby),
      contextExpired
        ? '本次会话上下文已超过 24 小时，回答时不要依赖旧消息。'
        : '可结合最近对话上下文回答，但不能编造未提供的信息。',
      careTopicContext
        ? `以下为用户正在阅读的照护专题原文，须优先据此回答，不得超出专题内容编造：\n${careTopicContext}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    return [
      { role: 'system', content: systemPrompt },
      ...history.map((message): DeepSeekChatMessage => ({
        role:
          message.role === AiMessageRole.USER
            ? 'user'
            : message.role === AiMessageRole.ASSISTANT
              ? 'assistant'
              : 'system',
        content: message.content,
      })),
      { role: 'user', content: question },
    ];
  }

  private static buildBabyContextLine(baby: Baby): string {
    const mode = resolveBabyProfileMode(baby);
    if (mode === BabyProfileMode.DUE && baby.expectedDate) {
      const status = computeDueDateStatus(baby.expectedDate);
      return [
        `【宝宝信息·服务端】用户处于预产期模式（未出生）。`,
        `小名 ${baby.name}；预产期 ${baby.expectedDate}；${buildDueAgeLabel(status)}；`,
        status.pregnancyWeek
          ? `当前孕周：第 ${status.pregnancyWeek} 周（须原样采用，禁止自行推算）。`
          : '当前推算孕周超出常规展示范围。',
        `回答须以孕期科普为主，不涉及出生后周龄喂养细则；若问出生后事项，可说明出生后再记录。`,
      ].join('');
    }

    if (!baby.birthDate) {
      return [
        `【宝宝信息·服务端】小名 ${baby.name}；出生日期未填写。`,
        baby.expectedDate
          ? `预产期 ${baby.expectedDate}（档案尚未切换为已出生，勿编造出生后周龄）。`
          : '无法计算周龄，回答时勿编造具体周龄或月龄。',
      ].join('');
    }

    return AiPromptService.buildBornBabyContextLine(baby);
  }

  /**
   * 已出生宝宝：注入服务端计算的周龄，避免模型自行换算出错。
   */
  private static buildBornBabyContextLine(baby: Baby): string {
    const weekAge = computeWeekAge(baby.birthDate!);
    const ageLabel = buildAgeLabel(baby.birthDate!, weekAge.daysSinceBirth);

    if (weekAge.daysSinceBirth < 0) {
      return [
        `【宝宝信息·服务端】小名 ${baby.name}；出生日期 ${baby.birthDate}（为未来日期，尚未出生）。`,
        `禁止按已出生周龄或月龄作答；若用户问出生后照护，可说明出生后再结合周龄咨询。`,
      ].join('');
    }

    const lines = [
      `【宝宝信息·服务端】以下周龄由服务器按出生日与当前日期计算，回答时必须原样采用：`,
      `小名 ${baby.name}；出生日期 ${baby.birthDate}；`,
      `当前周龄：第 ${weekAge.weekNumber} 周第 ${weekAge.dayInWeek} 天（出生后第 ${weekAge.daysSinceBirth} 天）；展示用月龄：${ageLabel}。`,
    ];

    if (baby.expectedDate) {
      lines.push(
        `历史预产期 ${baby.expectedDate}（仅档案背景，不得用于推算当前月龄、周龄或「X 个月大」）。`,
      );
    }

    return lines.join('');
  }
}

export { DISCLAIMER };
