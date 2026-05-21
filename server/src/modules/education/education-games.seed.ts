/**
 * 早教 games 种子写入服务。
 *
 * 仅在 games 表为空时写入，避免覆盖运营后续维护的数据。
 */
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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
}
