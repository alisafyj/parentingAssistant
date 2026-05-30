/**
 * 孕期内容与待产包勾选业务。
 */
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusinessException } from '../../common/exceptions/business.exception';
import {
  buildDueAgeLabel,
  computeDueDateStatus,
} from '../../common/utils/due-date.util';
import { BabyService } from '../baby/baby.service';
import { resolveBabyProfileMode } from '../baby/baby-profile.util';
import { BabyProfileMode } from '../baby/enums/baby-profile-mode.enum';
import { PatchHospitalBagDto } from './dto/patch-hospital-bag.dto';
import {
  HospitalBagIntro,
  HospitalBagItem,
  PrenatalContentService,
  PrenatalWeekItem,
} from './prenatal-content.service';
import { PrenatalChecklistRecord } from './entities/prenatal-checklist-record.entity';

export interface HospitalBagItemView extends HospitalBagItem {
  checked: boolean;
  checkedAt: string | null;
  note: string | null;
}

export interface HospitalBagView {
  babyId: string;
  intro: HospitalBagIntro;
  categories: Array<{
    key: string;
    label: string;
    description?: string;
    icon?: string;
  }>;
  items: HospitalBagItemView[];
  summary: {
    total: number;
    checked: number;
    requiredTotal: number;
    requiredChecked: number;
    progressText: string;
  };
}

export interface PrenatalCardView {
  title: string;
  content: string;
  sourceName: string;
}

export interface DueDashboardPrenatalBundle {
  prenatalCards: {
    babyChange: PrenatalCardView;
    motherChange: PrenatalCardView;
    prepareTask: PrenatalCardView;
  };
  prenatalEduSummary: {
    pregnancyWeek: number;
    theme: string;
    themeDescription: string;
    activityCount: number;
  };
  hospitalBagSummary: {
    total: number;
    checked: number;
    progressText: string;
  };
}

@Injectable()
export class PrenatalService {
  constructor(
    private readonly babyService: BabyService,
    private readonly content: PrenatalContentService,
    @InjectRepository(PrenatalChecklistRecord)
    private readonly checklistRepo: Repository<PrenatalChecklistRecord>,
  ) {}

  async getWeekForUser(
    userId: string,
    week: number,
    babyId?: string,
  ) {
    const baby = babyId
      ? await this.babyService.assertUserCanAccessBaby(babyId, userId)
      : await this.babyService.getDefaultBabyForUser(userId);
    this.assertDueBaby(baby);
    return this.content.getWeekDetail(baby.id, week);
  }

  async getHospitalBag(
    userId: string,
    babyId?: string,
  ): Promise<HospitalBagView> {
    const baby = babyId
      ? await this.babyService.assertUserCanAccessBaby(babyId, userId)
      : await this.babyService.getDefaultBabyForUser(userId);
    this.assertDueBaby(baby);
    return this.buildHospitalBagView(baby.id, userId);
  }

  async patchHospitalBagItem(
    userId: string,
    itemCode: string,
    dto: PatchHospitalBagDto,
  ): Promise<HospitalBagItemView> {
    await this.babyService.assertUserCanAccessBaby(dto.babyId, userId);
    const definition = this.content.findBagItemByCode(itemCode);
    if (!definition) {
      throw new BusinessException(404, '待产包清单项不存在');
    }

    let record = await this.checklistRepo.findOne({
      where: { babyId: dto.babyId, itemCode },
    });

    if (!record) {
      record = this.checklistRepo.create({
        babyId: dto.babyId,
        userId,
        itemCode,
        checked: dto.checked,
        checkedAt: dto.checked ? new Date() : null,
        note: dto.note?.trim() ?? null,
      });
    } else {
      record.checked = dto.checked;
      record.checkedAt = dto.checked ? new Date() : null;
      record.note = dto.note?.trim() ?? record.note;
      record.userId = userId;
    }

    const saved = await this.checklistRepo.save(record);
    return {
      ...definition,
      checked: saved.checked,
      checkedAt: saved.checkedAt?.toISOString() ?? null,
      note: saved.note,
    };
  }

  async buildDueDashboardBundle(
    babyId: string,
    userId: string,
    /** 首页当前浏览孕周（与孕周导航选中一致） */
    contentPregnancyWeek: number | null,
  ): Promise<DueDashboardPrenatalBundle> {
    const week = PrenatalService.clampDashboardWeek(contentPregnancyWeek);
    const weekItem = this.content.getWeekContentOrFallback(week);
    const bag = await this.buildHospitalBagView(babyId, userId);
    const prenatalEduSummary = this.content.getPrenatalEduSummary(week);

    return {
      prenatalCards: {
        babyChange: PrenatalService.toCard('宝宝本周', weekItem.babyChange, weekItem.sourceName),
        motherChange: PrenatalService.toCard('妈妈本周', weekItem.motherChange, weekItem.sourceName),
        prepareTask: PrenatalService.toCard('本周准备', weekItem.prepareTask, weekItem.sourceName),
      },
      prenatalEduSummary,
      hospitalBagSummary: bag.summary,
    };
  }

  getEduActivityByCode(code: string) {
    try {
      return this.content.getPrenatalEduActivityByCode(code);
    } catch {
      throw new BusinessException(404, '胎教活动不存在');
    }
  }

  private static clampDashboardWeek(week: number | null): number {
    if (week == null || !Number.isFinite(week)) {
      return 20;
    }
    return Math.min(40, Math.max(1, Math.floor(week)));
  }

  private async buildHospitalBagView(
    babyId: string,
    userId: string,
  ): Promise<HospitalBagView> {
    const definitions = this.content.listHospitalBagItems();
    const records = await this.checklistRepo.find({ where: { babyId } });
    const recordMap = new Map(records.map((row) => [row.itemCode, row]));

    const items: HospitalBagItemView[] = definitions.map((item) => {
      const record = recordMap.get(item.code);
      return {
        ...item,
        checked: record?.checked ?? false,
        checkedAt: record?.checkedAt?.toISOString() ?? null,
        note: record?.note ?? null,
      };
    });

    const checked = items.filter((item) => item.checked).length;
    const total = items.length;
    const requiredItems = items.filter((item) => item.required);
    const requiredChecked = requiredItems.filter((item) => item.checked).length;

    return {
      babyId,
      intro: this.content.getHospitalBagIntro(),
      categories: this.content.getHospitalBagCategories(),
      items,
      summary: {
        total,
        checked,
        requiredTotal: requiredItems.length,
        requiredChecked,
        progressText:
          total === 0
            ? '待产包清单准备中'
            : `已准备 ${checked}/${total} 项 · 必带 ${requiredChecked}/${requiredItems.length}`,
      },
    };
  }

  private assertDueBaby(
    baby: Awaited<ReturnType<BabyService['assertUserCanAccessBaby']>>,
  ): void {
    if (resolveBabyProfileMode(baby) !== BabyProfileMode.DUE) {
      throw new BusinessException(400, '当前宝宝不是预产期模式');
    }
    if (!baby.expectedDate) {
      throw new BusinessException(400, '缺少预产期');
    }
  }

  private static toCard(
    title: string,
    content: string,
    sourceName: string,
  ): PrenatalCardView {
    return { title, content, sourceName };
  }

  /** 供 Home 模块展示顶部倒计时文案 */
  static buildDueAgeLabelFromExpected(expectedDate: string): string {
    return buildDueAgeLabel(computeDueDateStatus(expectedDate));
  }
}
