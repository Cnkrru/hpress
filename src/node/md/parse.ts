/* 解析 Markdown：生成标题锚点、收集标题层级，并清理组件产物里的模板指令 */
import type MarkdownIt from 'markdown-it'

import type { Heading } from '../../type.node.ts'
import { setPageKey } from '../utils/pageKey.ts'
import { uniqueSlug } from '../utils/slug.ts'

/* ====================<parse>==================== */
/*
 * fn:解析 Markdown
 * des:为标题生成唯一锚点并收集层级，渲染后移除组件里遗留的 v-pre 属性
 * type:public
 * param:md Markdown 实例；source 原文；pageKey 页标识
 * return：正文 HTML 与标题数组
 */
export const parseMarkdown = (
  md: InstanceType<typeof MarkdownIt>,
  source: string,
  pageKey: string,
): { html: string; headings: Heading[] } => {
  setPageKey(pageKey)
  const tokens = md.parse(source, {})
  const headings: Heading[] = []
  const used = new Map<string, number>()

  tokens.forEach((token, index) => {
    if (token.type !== 'heading_open') return
    const inline = tokens[index + 1]
    const text = (inline?.content ?? '').replace(/[*_~`]/g, '').trim()
    const id = uniqueSlug(text, used)
    token.attrSet('id', id)
    headings.push({ id, text, level: Number(token.tag.slice(1)) })
  })

  const html = md.renderer
    .render(tokens, md.options, {})
    .replace(/\s+v-pre(?=[\s>])/g, '')
  return { html, headings }
}
