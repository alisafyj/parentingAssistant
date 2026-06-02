import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BabyService } from '../baby/baby.service';
import { HealthScheduleService } from '../health-schedule/health-schedule.service';
import { HealthScheduleType } from '../health-schedule/enums/health-schedule-type.enum';
import { ReminderPreference } from './entities/reminder-preference.entity';
import { ReminderPushLog } from './entities/reminder-push-log.entity';
import { UpdateReminderPreferenceDto } from './dto/update-reminder-preference.dto';
import { ReminderPushStatus } from './enums/reminder-push-status.enum';
import { ReminderType } from './enums/reminder-type.enum';

export interface ReminderPreferenceView {
  babyId: string;
  vaccineEnabled: boolean;
  checkupEnabled: boolean;
  dailySummaryEnabled: boolean;
  advanceDays: number;
  subscriptionState: Record<string, string>;
  templateIds: {
    vaccine: string | null;
    checkup: string | null;
    dailySummary: string | null;
  };
}

@Injectable()
export class ReminderService {
  private readonly logger = new Logger(ReminderService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly babyService: BabyService,
    private readonly healthScheduleService: HealthScheduleService,
    @InjectRepository(ReminderPreference)
    private readonly prefRepo: Repository<ReminderPreference>,
    @InjectRepository(ReminderPushLog)
    private readonly pushLogRepo: Repository<ReminderPushLog>,
  ) {}

  async getPreferences(
    userId: string,
    babyId: string,
  ): Promise<ReminderPreferenceView> {
    await this.babyService.assertUserCanAccessBaby(babyId, userId);
    const pref = await this.findOrCreate(userId, babyId);
    return this.toView(pref);
  }

  async updatePreferences(
    userId: string,
    babyId: string,
    dto: UpdateReminderPreferenceDto,
  ): Promise<ReminderPreferenceView> {
    await this.babyService.assertUserCanAccessBaby(babyId, userId);
    const pref = await this.findOrCreate(userId, babyId);

    const prev = {
      vaccine: pref.vaccineEnabled,
      checkup: pref.checkupEnabled,
      daily: pref.dailySummaryEnabled,
    };

    if (dto.vaccineEnabled !== undefined) {
      pref.vaccineEnabled = dto.vaccineEnabled;
    }
    if (dto.checkupEnabled !== undefined) {
      pref.checkupEnabled = dto.checkupEnabled;
    }
    if (dto.dailySummaryEnabled !== undefined) {
      pref.dailySummaryEnabled = dto.dailySummaryEnabled;
    }
    if (dto.advanceDays !== undefined) {
      pref.advanceDays = dto.advanceDays;
    }
    if (dto.subscriptionState !== undefined) {
      pref.subscriptionState = {
        ...(pref.subscriptionState ?? {}),
        ...dto.subscriptionState,
      };
    }

    const saved = await this.prefRepo.save(pref);
    await this.writeMockLogsIfEnabled(userId, babyId, prev, saved);
    return this.toView(saved);
  }

  private async findOrCreate(
    userId: string,
    babyId: string,
  ): Promise<ReminderPreference> {
    let pref = await this.prefRepo.findOne({ where: { userId, babyId } });
    if (!pref) {
      pref = this.prefRepo.create({
        userId,
        babyId,
        vaccineEnabled: false,
        checkupEnabled: false,
        dailySummaryEnabled: false,
        advanceDays: 0,
        subscriptionState: {},
      });
      pref = await this.prefRepo.save(pref);
    }
    return pref;
  }

  private toView(pref: ReminderPreference): ReminderPreferenceView {
    return {
      babyId: pref.babyId,
      vaccineEnabled: pref.vaccineEnabled,
      checkupEnabled: pref.checkupEnabled,
      dailySummaryEnabled: pref.dailySummaryEnabled,
      advanceDays: pref.advanceDays,
      subscriptionState: pref.subscriptionState ?? {},
      templateIds: {
        vaccine: this.config.get<string>('WECHAT_SUBSCRIBE_TEMPLATE_VACCINE') || null,
        checkup: this.config.get<string>('WECHAT_SUBSCRIBE_TEMPLATE_CHECKUP') || null,
        dailySummary:
          this.config.get<string>('WECHAT_SUBSCRIBE_TEMPLATE_DAILY_SUMMARY') || null,
      },
    };
  }

  /** 新开启的提醒写 mock 推送日志，模板 ID 未配置时不调用微信 API */
  private async writeMockLogsIfEnabled(
    userId: string,
    babyId: string,
    prev: { vaccine: boolean; checkup: boolean; daily: boolean },
    next: ReminderPreference,
  ): Promise<void> {
    const toggles: Array<{ type: ReminderType; enabled: boolean; was: boolean; key: string }> = [
      {
        type: ReminderType.VACCINE,
        enabled: next.vaccineEnabled,
        was: prev.vaccine,
        key: 'vaccine',
      },
      {
        type: ReminderType.CHECKUP,
        enabled: next.checkupEnabled,
        was: prev.checkup,
        key: 'checkup',
      },
      {
        type: ReminderType.DAILY_SUMMARY,
        enabled: next.dailySummaryEnabled,
        was: prev.daily,
        key: 'dailySummary',
      },
    ];

    const now = new Date();
    for (const item of toggles) {
      if (!item.enabled || item.was) {
        continue;
      }
      const templateId = this.toView(next).templateIds[
        item.key as 'vaccine' | 'checkup' | 'dailySummary'
      ];
      const status = templateId
        ? ReminderPushStatus.PENDING
        : ReminderPushStatus.MOCK_SENT;

      const scheduleType =
        item.type === ReminderType.VACCINE
          ? HealthScheduleType.VACCINE
          : item.type === ReminderType.CHECKUP
            ? HealthScheduleType.CHECKUP
            : undefined;
      const scheduleItems =
        scheduleType !== undefined
          ? await this.healthScheduleService.getPushCandidates(
              babyId,
              next.advanceDays,
              scheduleType,
            )
          : [];

      await this.pushLogRepo.save(
        this.pushLogRepo.create({
          userId,
          babyId,
          reminderType: item.type,
          status,
          scheduledAt: now,
          sentAt: status === ReminderPushStatus.MOCK_SENT ? now : null,
          payload: {
            mode: templateId ? 'pending_real_push' : 'mock',
            advanceDays: next.advanceDays,
            templateId,
            scheduleItems,
          },
        }),
      );

      if (!templateId) {
        this.logger.log(
          `Mock reminder enabled baby=${babyId} type=${item.type} (no template id)`,
        );
      }
    }
  }
}
