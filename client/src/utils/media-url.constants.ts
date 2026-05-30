/**
 * 已上传对象存储、需拼 CDN 前缀的内容资源。
 * 胎教封面等小体积素材走包内路径（见 copy patterns），避免 CDN 404。
 */
export const CDN_ASSET_PREFIXES = [
  '/assets/content/games/',
  '/assets/content/foods/',
] as const
