import { webcrypto } from 'node:crypto';

// Node 18 等环境下 globalThis.crypto 可能不存在；
// @nestjs/typeorm（以及部分依赖）会直接用 crypto.randomUUID()，需在加载 AppModule 前补齐。
if (!(globalThis as unknown as { crypto?: typeof webcrypto }).crypto) {
  Object.defineProperty(globalThis, 'crypto', {
    value: webcrypto,
    configurable: true,
    enumerable: true,
    writable: true,
  });
}
