/**
 * 早教 games 种子写入服务。
 *
 * 仅在 games 表为空时写入，避免覆盖运营后续维护的数据。
 */
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { GAME_SEED_ROWS, GAME_SEED_STATUS } from './data/games.seed';
import { Game } from './entities/game.entity';

@Injectable()
export class EducationGamesSeedService implements OnModuleInit {
  private readonly logger = new Logger(EducationGamesSeedService.name);

  constructor(
    @InjectRepository(Game)
    private readonly gameRepo: Repository<Game>,
  ) {}

  async onModuleInit(): Promise<void> {
    const count = await this.gameRepo.count();
    if (count > 0) {
      await this.backfillSeedCodes();
      return;
    }

    const rows = GAME_SEED_ROWS.map((row) =>
      this.gameRepo.create({
        ...row,
        status: GAME_SEED_STATUS,
      }),
    );
    await this.gameRepo.save(rows);
    this.logger.log(`已写入 ${rows.length} 条早教游戏种子数据`);
  }

  /**
   * 回填早期 P0 种子数据的稳定 code。
   *
   * 背景：游戏库列表会过滤 `code IS NOT NULL`，旧种子没有 code 时会导致
   * 游客游戏库为空。这里仅按「标题 + 模块 + code 为空」回填，不覆盖运营内容。
   */
  private async backfillSeedCodes(): Promise<void> {
    let updatedCount = 0;

    for (const row of GAME_SEED_ROWS) {
      const result = await this.gameRepo.update(
        {
          title: row.title,
          module: row.module,
          code: IsNull(),
        },
        { code: row.code },
      );
      updatedCount += result.affected ?? 0;
    }

    if (updatedCount > 0) {
      this.logger.log(`已回填 ${updatedCount} 条早教游戏种子 code`);
    }
  }
}
