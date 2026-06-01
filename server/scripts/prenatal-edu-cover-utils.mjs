/**
 * 胎教活动封面路径（JSON / 脚本共用）。
 * 对象存储键：assets/content/prenatal/edu/{code}.png（与 TOS 上传路径一致）。
 */

export const PRENATAL_EDU_CDN_BASE =
  'https://xiaoyouyuer.tos-cn-beijing.volces.com';

/** JSON 中每条活动对应的封面公网相对路径 */
export function coverImageForCode(code) {
  return `/assets/content/prenatal/edu/${code}.png`;
}

/** 相对路径 → 完整 CDN URL */
export function prenatalEduCoverCdnUrl(code) {
  return `${PRENATAL_EDU_CDN_BASE}${coverImageForCode(code)}`;
}
