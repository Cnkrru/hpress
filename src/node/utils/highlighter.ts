/* shiki 高亮器：扫描完文章围栏语言后初始化，渲染阶段同步取用 */
import type { Highlighter } from 'shiki'

let highlighter: Highlighter | null = null

/* ====================<highlighter>==================== */
/*
 * fn:获取高亮器
 * des:返回已初始化的 shiki 实例，未初始化时抛错
 * type:public
 * param:无
 * return：shiki 高亮器实例
 */
export const getHighlighter = (): Highlighter => {
  if (!highlighter) throw new Error('shiki 高亮器尚未初始化，请先调用 setupHighlighter')
  return highlighter
}

/*
 * fn:设置高亮器
 * des:保存初始化完成的 shiki 实例，供渲染阶段同步取用
 * type:public
 * param:next shiki 高亮器实例
 * return：无
 */
export const setHighlighter = (next: Highlighter): void => {
  highlighter = next
}
