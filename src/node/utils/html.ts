/* HTML 转义：页面片段与属性值统一走这里 */

/* ====================<html>==================== */
/*
 * fn:HTML 转义
 * des:把文本中的 & < > " 转义为实体，供页面片段与属性值使用
 * type:public
 * param:value 待转义内容
 * return：转义后的字符串
 */
export const escapeHtml = (value: unknown): string =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
