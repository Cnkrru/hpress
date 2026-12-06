/* 上一篇 / 下一篇导航 */
import { escapeHtml } from '../utils/html.ts'
import type { NavLink } from '../../type.node.ts'

/*
 * fn:上下篇 HTML
 * des:有链接渲染为可点卡片，无链接渲染为占位卡片
 * type:public
 * param:prev 上一篇；next 下一篇
 * return：导航 HTML
 */
export const postNavHtml = (prev: NavLink | null, next: NavLink | null): string => {
  const pre = prev
    ? `<a class="post-btn pre-post" href="${escapeHtml(prev.link)}"><div class="post-label">上一篇</div><div class="post-title">${escapeHtml(prev.title)}</div></a>`
    : `<span class="post-btn pre-post is-disabled"><div class="post-label">上一篇</div><div class="post-title">已是第一篇</div></span>`
  const nxt = next
    ? `<a class="post-btn next-post" href="${escapeHtml(next.link)}"><div class="post-label">下一篇</div><div class="post-title">${escapeHtml(next.title)}</div></a>`
    : `<span class="post-btn next-post is-disabled"><div class="post-label">下一篇</div><div class="post-title">已是最后一篇</div></span>`
  return `<div class="postnav-area">${pre}${nxt}</div>`
}
