/**
 * 将 src 游戏封面同步到 dist（Taro copy 在 watch 模式下不一定会覆盖已有文件）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.join(root, '../src/assets/content/games');
const distDir = path.join(root, '../dist/assets/content/games');

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const srcPath = path.join(from, entry.name);
    const distPath = path.join(to, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, distPath);
      continue;
    }
    fs.copyFileSync(srcPath, distPath);
  }
}

if (!fs.existsSync(srcDir)) {
  console.error(`源目录不存在: ${srcDir}`);
  process.exit(1);
}

copyDir(srcDir, distDir);
console.log(`已同步游戏封面: ${srcDir} -> ${distDir}`);
