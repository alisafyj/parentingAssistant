/** 仅以下前缀的静态资源走 CDN（如游戏/辅食封面），其余 /assets/ 保留在小程序包内 */
export const CDN_ASSET_PREFIXES = ['/assets/content/'] as const
