/**
 * 胎教活动封面路径（JSON / 脚本共用）。
 * 展示时与早教游戏、辅食图相同：存相对路径，由前端 mediaUrl 拼 CDN。
 */

/** JSON 中每条活动对应的封面路径（CDN 对象键同名） */
export function coverImageForCode(code) {
  return `/assets/content/prenatal/edu/${code}.png`;
}
