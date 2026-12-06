/* XML 转义 */

/* ====================<xml>==================== */
/*
 * fn:XML 转义
 * des:把 & < > " ' 转义为实体，供 sitemap 输出
 * type:public
 * param:value 待转义内容
 * return：转义后的字符串
 */
export const escapeXml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
