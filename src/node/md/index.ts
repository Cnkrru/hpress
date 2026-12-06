/*
 * markdown-it 初始化 + 围栏渲染 + shiki 编译期高亮
 * 编译期组件插件由同目录的 registry.ts 统一挂载。
 */
import { katex } from '@mdit/plugin-katex'
import MarkdownIt from 'markdown-it'
import type { BundledLanguage } from 'shiki'
import { createCssVariablesTheme, createHighlighter } from 'shiki'
import type { PluginContext } from './base.ts'
import { splitRow, toolbar } from './base.ts'
import { componentFenceLangs, renderComponentFence, setupComponentPlugins } from './registry.ts'
import { getHighlighter, setHighlighter } from '../utils/highlighter.ts'
import { fenceLang, safeLang } from '../utils/lang.ts'
import { getPageKey } from '../utils/pageKey.ts'

// 高亮主题（CSS 变量驱动，随主题切换变色）
const highlightTheme = createCssVariablesTheme()
// 已提示过的语言：同一语言只提示一次，避免旧写法围栏刷屏
const warnedLangs = new Set<string>()

/* ====================<code-shell>==================== */
// 代码块外壳：语言类名 + 顶栏（含复制按钮）+ 高亮产物
const codeShell = (lang: string, highlighted: string): string => `
<div class="language-${lang}">
<div class="code-toolbar">
<span class="lang lang-${lang}"><span class="lang-dot"></span>${lang}</span>
<button class="copy" type="button" aria-label="复制代码"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></button>
</div>
${highlighted}
</div>`

/* ====================<markdown-it>==================== */
/*
 * fn:创建 markdown-it 实例
 * des:初始化实例并挂载围栏渲染规则与组件插件，围栏先交给组件拦截，未命中再走 shiki 高亮
 * type:public
 * param:无
 * return：markdown-it 实例
 */
export const createMdInstance = (): InstanceType<typeof MarkdownIt> => {
  const md = new MarkdownIt({ html: true, linkify: true, typographer: false })

  // 数学公式：$行内$ / $$块级$$，语法错误按原文降级，不阻断构建
  md.use(katex)

  /*
   * fn:高亮单段代码
   * des:剥掉围栏末尾换行后交给 shiki；语言缺失或失败时回退纯文本
   * type:private
   * param:codeText 代码文本，lang 语言名
   * return：高亮后的 HTML
   */
  const highlight = (codeText: string, lang: string): string => {
    // shiki 会把围栏末尾换行也渲染成空行 span，高亮前先剥掉
    const body = codeText.replace(/\n+$/, '')
    const panelLang = fenceLang(lang)
    try {
      return getHighlighter().codeToHtml(body, { lang: panelLang, theme: highlightTheme })
    } catch {
      if (!warnedLangs.has(panelLang)) {
        warnedLangs.add(panelLang)
        console.warn(`[md] 语言 ${panelLang} 无语法支持，按纯文本处理`)
      }
      return getHighlighter().codeToHtml(body, { lang: 'text', theme: highlightTheme })
    }
  }

  /*
   * fn:创建插件上下文
   * des:组装转义、公共片段、当前页标识与高亮函数供组件插件使用
   * type:private
   * param:无
   * return：插件上下文对象
   */
  const makeCtx = (): PluginContext => ({
    escapeHtml: md.utils.escapeHtml,
    toolbar,
    splitRow,
    pageKey: getPageKey(),
    highlight,
  })

  md.renderer.rules.fence = (tokens, idx) => {
    const token = tokens[idx]
    if (!token) return ''
    const info = md.utils.unescapeAll(token.info).trim()
    const lang = fenceLang(info)
    const safe = safeLang(lang) || 'text'

    const componentHtml = renderComponentFence(makeCtx(), lang, token.content, info)
    if (componentHtml !== null) return componentHtml

    return codeShell(safe, highlight(token.content, safe))
  }

  setupComponentPlugins(md, makeCtx)
  return md
}

/* ====================<shiki-highlighter>==================== */

/*
 * fn:初始化高亮器
 * des:扫描所有文章的围栏语言，初始化 highlighter 并逐个加载语法，围栏组件语言不进 shiki
 * type:public
 * param:sources 文章源码列表
 * return：无
 */
export const setupHighlighter = async (sources: string[]): Promise<void> => {
  const scan = new MarkdownIt({ html: true, linkify: true, typographer: false })
  const langs = new Set<string>(['text'])

  for (const source of sources) {
    for (const token of scan.parse(source, {})) {
      if (token.type !== 'fence') continue
      const lang = fenceLang(scan.utils.unescapeAll(token.info))
      // 围栏组件（console 等）不是真语言，不进 shiki
      if (componentFenceLangs.has(lang)) continue
      langs.add(lang)
    }
  }

  const highlighter = await createHighlighter({
    themes: [highlightTheme],
    langs: ['text'],
  })
  const missing: string[] = []
  for (const lang of langs) {
    if (lang === 'text') continue
    try {
      await highlighter.loadLanguage(lang as BundledLanguage)
    } catch {
      missing.push(lang)
    }
  }
  if (missing.length > 0) {
    for (const lang of missing) warnedLangs.add(lang)
    console.warn(`[md] 以下语言无语法支持，按纯文本处理：${missing.join(', ')}`)
  }
  setHighlighter(highlighter)
}
