/* 仓库外链：文章编辑入口与仓库首页 */
import { escapeHtml } from '../utils/html.ts'
import type { ResolvedConfig } from '../../config/site.config.ts'

/* 只编码路径段、保留分隔符，避免 / 被整体编码 */
const encodePath = (p: string) =>
  p
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/')

/*
 * fn:仓库首页链接
 * des:配置了 repo.url 才返回地址，未配置返回空串
 * type:public
 * param:config 站点配置
 * return：仓库首页地址
 */
export const repoHomeUrl = (config: ResolvedConfig): string =>
  config.repo.url ? `https://github.com/${config.repo.url}` : ''

/*
 * fn:文章编辑链接
 * des:由文章 id 拼出 GitHub 的编辑页；repo.url 为空时返回空串
 * type:public
 * param:config 站点配置；id 文章 id
 * return：编辑页地址
 */
export const editUrl = (config: ResolvedConfig, id: string): string =>
  config.repo.url
    ? `https://github.com/${config.repo.url}/edit/${config.repo.branch}/${encodePath(`${config.repo.docsDir}/${id}.md`)}`
    : ''

/*
 * fn:编辑入口 HTML
 * des:无仓库配置时返回空串，避免死链
 * type:public
 * param:config 站点配置；id 文章 id
 * return：编辑入口 HTML
 */
export const editLinkHtml = (config: ResolvedConfig, id: string): string => {
  const href = editUrl(config, id)
  if (!href) return ''
  return `<a class="edit" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" aria-label="在 GitHub 上编辑此页"><svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M11.013 1.427a1.75 1.75 0 0 1 2.474 0l1.086 1.086a1.75 1.75 0 0 1 0 2.474l-8.61 8.61c-.21.21-.47.364-.756.445l-3.251.93a.75.75 0 0 1-.927-.928l.929-3.25c.081-.286.235-.547.445-.758l8.61-8.61zm.176 4.823L9.75 4.81l-6.286 6.287a.25.25 0 0 0-.064.108l-.558 1.953 1.953-.558a.249.249 0 0 0 .108-.064l6.286-6.286z"/></svg><span class="text">在 GitHub 上编辑此页</span></a>`
}
