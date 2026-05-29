/**
 * 游戏封面导入 URL 解析单测。
 */
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { GameModule } from '../modules/education/enums/game-module.enum';
import {
  gameCoverPublicUrl,
  resolveGameCoverImageForImport,
} from './game-media.util';

describe('resolveGameCoverImageForImport', () => {
  const item = {
    code: 'lang_action_word_w024_w052',
    module: GameModule.LANGUAGE,
    abilityTags: ['语言启蒙'],
    coverImage:
      '/assets/content/games/yuyanqimeng/lang_action_word_w024_w052.jpg',
  };

  it('本地无文件时使用内容包 coverImage（CDN 公网路径）', () => {
    const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'xb-game-import-'));
    try {
      expect(resolveGameCoverImageForImport(item, repoRoot)).toBe(item.coverImage);
    } finally {
      fs.rmSync(repoRoot, { recursive: true, force: true });
    }
  });

  it('本地有文件时优先使用本地推导路径', () => {
    const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'xb-game-import-'));
    const jpgDir = path.join(
      repoRoot,
      'client/src/assets/content/games/yuyanqimeng',
    );
    fs.mkdirSync(jpgDir, { recursive: true });
    const jpgPath = path.join(jpgDir, `${item.code}.jpg`);
    fs.writeFileSync(jpgPath, 'x');
    try {
      expect(resolveGameCoverImageForImport(item, repoRoot)).toBe(
        gameCoverPublicUrl(item.code, 'yuyanqimeng'),
      );
    } finally {
      fs.rmSync(repoRoot, { recursive: true, force: true });
    }
  });

  it('内容包为 https 时原样保留', () => {
    const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'xb-game-import-'));
    const httpsUrl =
      'https://xiaoyouyuer.tos-cn-beijing.volces.com/assets/content/games/yuyanqimeng/lang_action_word_w024_w052.jpg';
    try {
      expect(
        resolveGameCoverImageForImport(
          { ...item, coverImage: httpsUrl },
          repoRoot,
        ),
      ).toBe(httpsUrl);
    } finally {
      fs.rmSync(repoRoot, { recursive: true, force: true });
    }
  });

  it('无本地文件且 coverImage 无效时返回 null', () => {
    const repoRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'xb-game-import-'));
    try {
      expect(
        resolveGameCoverImageForImport(
          { ...item, coverImage: '/assets/guest/foo.png' },
          repoRoot,
        ),
      ).toBeNull();
    } finally {
      fs.rmSync(repoRoot, { recursive: true, force: true });
    }
  });
});
