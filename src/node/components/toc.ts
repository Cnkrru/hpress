/* 目录：由正文标题生成右侧目录与移动端目录 */
import { escapeHtml } from '../utils/html.ts'
import type { Heading } from '../../type.node.ts'

/*
 * fn:右侧目录 HTML
 * des:每个标题输出一个按钮，层级用左内边距表达
 * type:public
 * param:headings 标题数组
 * return：目录 HTML；无标题时为空串
 */
export const tocHtml = (headings: Heading[]): string => {
  if (headings.length === 0) return ''
  const items = headings
    .map(
      (h) =>
        `<button type="button" class="toc-item" data-toc="${escapeHtml(h.id)}" style="padding-left:${6 + (h.level - 1) * 12}px">${escapeHtml(h.text)}</button>`,
    )
    .join('')
  return `<div class="toc-box"><div class="toc-head"><span>目录</span></div><div class="toc-list">${items}</div></div>`
}

/*
 * fn:移动端目录 HTML
 * des:与右侧目录同源，输出到顶栏下拉面板
 * type:public
 * param:headings 标题数组
 * return：目录按钮 HTML
 */
export const localTocHtml = (headings: Heading[]): string =>
  headings
    .map(
      (h) =>
        `<button type="button" class="ln-item" data-toc="${escapeHtml(h.id)}" style="padding-left:${12 + (h.level - 1) * 14}px">${escapeHtml(h.text)}</button>`,
    )
    .join('')
