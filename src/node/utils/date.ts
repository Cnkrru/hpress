/* 日期工具：统一输出 YYYY-MM-DD */

/* ====================<date>==================== */
/*
 * fn:时间戳转日期
 * des:按本地时区把 Date 拼成 YYYY-MM-DD，避免 toISOString 的时差挪日
 * type:public
 * param:time 时间对象或时间戳
 * return：YYYY-MM-DD 字符串
 */
export const toDate = (time: Date | number): string => {
  const d = time instanceof Date ? time : new Date(time)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
