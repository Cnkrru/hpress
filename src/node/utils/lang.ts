/* 代码围栏语言名处理 */

/* ====================<lang>==================== */
/*
 * fn:解析围栏语言
 * des:取首个词、去掉行内属性后缀并统一小写，缺省为 text
 * type:public
 * param:info 围栏语言信息
 * return：规范化后的语言名
 */
// 取首个词、去掉 `ts{1}` 这类行内属性后缀、统一小写
export const fenceLang = (info: string): string => {
  const first = info.split(/\s+/)[0] || 'text'
  return (first.replace(/\{.*$/, '') || 'text').toLowerCase()
}

/*
 * fn:清洗语言名
 * des:只保留字母数字下划线连字符，防止注入类名或属性
 * type:public
 * param:lang 原始语言名
 * return：清洗后的语言名
 */
// 只保留字母数字下划线连字符，防止注入类名/属性
export const safeLang = (lang: string): string => String(lang).replace(/[^\w-]/g, '')
