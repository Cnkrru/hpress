/* 站点构建入口：扫描 docs/ 与模板，生成 dist 下的首页、文章页、404、搜索数据与静态资源 */
import { copyFile, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises'
import { cp } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build as esbuild } from 'esbuild'

import {
  resolveConfig,
  type HpConfig,
  type ResolvedConfig,
} from '../../config/site.config.ts'
import type { Heading, Post, SeoInput, SidebarNode } from '../../type.node.ts'
import { editLinkHtml, repoHomeUrl } from '../components/edit.ts'
import { postNavHtml } from '../components/postnav.ts'
import {
  deriveSidebar,
  flattenSidebar,
  sidebarHtml,
  titleOf,
} from '../components/sidebar.ts'
import { localTocHtml, tocHtml } from '../components/toc.ts'
import { createMdInstance, setupHighlighter } from '../md/index.ts'
import { parseMarkdown } from '../md/parse.ts'
import { rssXml, seoValues, sitemapXml } from '../seo/meta.ts'
import { toDate } from '../utils/date.ts'
import { escapeHtml } from '../utils/html.ts'
import { render } from '../utils/template.ts'
import { fail, label, link, muted, success, warn } from '../utils/term.ts'

// 项目根取执行目录，引擎资源取包根：init 出来的项目可独立运行
const PROJECT_ROOT = process.cwd()
const ENGINE_ROOT = fileURLToPath(new URL('../../..', import.meta.url))
const WEB_DIR = join(ENGINE_ROOT, 'src', 'web')
const TEMPLATE_DIR = join(WEB_DIR, 'template')
const DIST_DIR = join(PROJECT_ROOT, 'dist')
// KaTeX 发行文件（CSS + 字体）随插件依赖安装，构建期直接落盘
const KATEX_DIST = dirname(createRequire(import.meta.url).resolve('katex'))

let config: ResolvedConfig
let DOCS_DIR = ''

/*
 * fn:读取用户配置
 * des:从项目根的 .hp/hp.config.ts 动态导入，带时间戳绕开模块缓存，配置改动可在 watch 中生效
 * type:private
 * param:root 项目根
 * return：用户配置对象
 */
const loadUserConfig = async (root: string): Promise<HpConfig> => {
  const file = join(root, '.hp', 'hp.config.ts')
  const existed = await stat(file).then(() => true).catch(() => false)
  if (!existed) throw new Error(`未找到配置文件：${file}`)
  const module = await import(`${pathToFileURL(file).href}?t=${Date.now()}`)
  return (module.default ?? {}) as HpConfig
}

/* ====================<docs>==================== */
type DocFile = { file: string; id: string; abs: string; raw: string; update: string }

/*
 * fn:扫描文档
 * des:递归收集 docs/ 下的 md，顶层 index.md 作为首页单独返回；超过 maxDepth 的分支跳过
 * type:private
 * param:dir 当前目录；prefix 相对前缀；depth 当前层级；out 结果数组
 * return：无
 */
const walkDocs = async (
  dir: string,
  prefix: string,
  depth: number,
  out: string[],
): Promise<void> => {
  if (depth > config.maxDepth) {
    console.warn(`${label('build')} ${warn(`目录 ${prefix} 超过最大层级，已跳过`)}`)
    return
  }
  const entries = await readdir(dir, { withFileTypes: true })
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    if (depth === 1 && entry.name === 'index.md') continue
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name
    if (entry.isDirectory()) {
      await walkDocs(join(dir, entry.name), rel, depth + 1, out)
    } else if (entry.name.endsWith('.md')) {
      out.push(rel)
    }
  }
}

/*
 * fn:读取文档
 * des:读取 md 源码并取文件 mtime 作为最后编辑时间
 * type:private
 * param:files 相对 docs/ 的文件路径
 * return：文档数组
 */
const loadDocs = async (files: string[]): Promise<DocFile[]> =>
  Promise.all(
    files.map(async (file) => {
      const abs = join(DOCS_DIR, file)
      const [raw, info] = await Promise.all([readFile(abs, 'utf8'), stat(abs)])
      return {
        file,
        id: file.replace(/\.md$/, ''),
        abs,
        raw,
        update: toDate(info.mtime),
      }
    }),
  )

/* 检索用正文：剥掉 markdown 标记，代码内容保留 */
const toPlainText = (source: string): string =>
  source
    .replace(/^\s*```.*$/gm, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s{0,3}>\s?/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/[`*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 2000)

/* ====================<html>==================== */
const GITHUB_ICON = `<svg class="icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-label="GitHub"><path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656"/></svg>`

/* 顶栏导航：当前页加 router-link-active，沿用 v1 的高亮类名 */
const navHtml = (currentLink: string): string => {
  const items = config.nav
    .map((item) => {
      const external = /^https?:\/\//.test(item.link)
      const active = item.link === currentLink ? ' class="router-link-active"' : ''
      const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : ''
      return `<li class="nav-item"><a href="${escapeHtml(item.link)}"${active}${attrs}>${escapeHtml(item.text)}</a></li>`
    })
    .join('')
  return `<nav class="nav"><ul class="nav-links">${items}</ul></nav>`
}

/* 仓库入口：未配置 repo.url 时不渲染，避免死链 */
const repoLinkHtml = (): string => {
  const url = repoHomeUrl(config)
  return url
    ? `<a class="el-link" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" title="GitHub">${GITHUB_ICON}</a>`
    : ''
}

/* 移动端本地导航条：菜单 + 本页目录 */
const localNavHtml = (headings: Heading[]): string => {
  const menu = `<button class="ln-btn" id="local-menu" aria-label="打开导航菜单"><svg class="ln-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg><span>菜单</span></button>`
  if (headings.length === 0) return `<div class="local-nav">${menu}</div>`
  const toc = `<button class="ln-btn ln-toc" id="local-toc-btn" aria-expanded="false" aria-label="本页目录"><span>本页目录</span><svg class="ln-icon ln-caret" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg></button><nav class="ln-panel" id="local-toc-panel" hidden>${localTocHtml(headings)}</nav>`
  return `<div class="local-nav">${menu}${toc}</div>`
}

/* 每页共用的站点外壳 */
const page = (
  content: string,
  seo: SeoInput,
  options: { currentLink: string; headerClass?: string; localNav?: string },
): string =>
  render(layoutTpl, {
    ...seoValues(seo, config),
    SITE_TITLE: escapeHtml(config.title),
    NAV: navHtml(options.currentLink),
    REPO_LINK: repoLinkHtml(),
    HEADER_CLASS: options.headerClass ?? '',
    LOCAL_NAV: options.localNav ?? '',
    COPYRIGHT: escapeHtml(config.copyright),
    CONTENT: content,
  })

/* ====================<build>==================== */
let layoutTpl = ''
let indexTpl = ''
let postTpl = ''
let notFoundTpl = ''

/*
 * fn:读取模板
 * des:读取 layout / index / post / 404 四份模板
 * type:private
 * param:无
 * return：无
 */
const loadTemplates = async (): Promise<void> => {
  const read = (name: string) => readFile(join(TEMPLATE_DIR, `${name}.html`), 'utf8')
  ;[layoutTpl, indexTpl, postTpl, notFoundTpl] = await Promise.all([
    read('layout/layout'),
    read('index'),
    read('post'),
    read('404'),
  ])
}

/*
 * fn:构建站点
 * des:读模板与文档，清空并重建 dist，输出页面、搜索数据、sitemap 与静态资源
 * type:public
 * param:无
 * return：无
 */
export const build = async (): Promise<void> => {
  config = resolveConfig(await loadUserConfig(PROJECT_ROOT))
  DOCS_DIR = join(PROJECT_ROOT, config.docsDir)

  const docsExisted = await stat(DOCS_DIR).then((info) => info.isDirectory()).catch(() => false)
  if (!docsExisted) throw new Error(`内容目录不存在：${DOCS_DIR}`)

  await loadTemplates()

  const files: string[] = []
  await walkDocs(DOCS_DIR, '', 1, files)

  const homePath = join(DOCS_DIR, 'index.md')
  const homeExists = await stat(homePath).then(() => true).catch(() => false)
  const homeRaw = homeExists ? await readFile(homePath, 'utf8') : ''

  const docs = await loadDocs(files)
  await setupHighlighter([...docs.map((doc) => doc.raw), homeRaw])
  const md = createMdInstance()

  const homeContent = homeExists
    ? parseMarkdown(md, homeRaw, 'home').html
    : `<h1>${escapeHtml(config.title)}</h1>`

  const postsById = new Map<string, Post>()
  for (const doc of docs) {
    const parsed = parseMarkdown(md, doc.raw, doc.id)
    postsById.set(doc.id, {
      id: doc.id,
      title: titleOf(doc.id),
      link: `/post/${doc.id}.html`,
      update: doc.update,
      headings: parsed.headings,
      content: parsed.html,
      prev: null,
      next: null,
    })
  }

  const sidebarTree: SidebarNode[] = deriveSidebar(files)
  const flat = flattenSidebar(sidebarTree)
  const posts: Post[] = []

  flat.forEach((entry, index) => {
    const post = postsById.get(entry.id)
    if (!post) return
    const prev = index > 0 ? flat[index - 1] : null
    const next = index < flat.length - 1 ? flat[index + 1] : null
    post.prev = prev ? { title: prev.title, link: prev.link } : null
    post.next = next ? { title: next.title, link: next.link } : null
    posts.push(post)
  })

  await rm(DIST_DIR, { recursive: true, force: true })
  await mkdir(join(DIST_DIR, 'assets'), { recursive: true })

  /* ====================<post>==================== */
  for (const post of posts) {
    const content = render(postTpl, {
      SIDEBAR: sidebarHtml(sidebarTree, post.link),
      CONTENT: post.content,
      UPDATED: post.update ? `最后编辑于 ${escapeHtml(post.update)}` : '',
      EDIT_LINK: editLinkHtml(config, post.id),
      POST_NAV: postNavHtml(post.prev, post.next),
      TOC: tocHtml(post.headings),
    })
    const title = post.title === config.title ? config.title : `${post.title} - ${config.title}`
    const html = page(
      content,
      { title, description: config.description, route: post.link, type: 'article' },
      {
        currentLink: post.link,
        headerClass: ' is-post',
        localNav: localNavHtml(post.headings),
      },
    )
    const target = join(DIST_DIR, 'post', `${post.id}.html`)
    await mkdir(dirname(target), { recursive: true })
    await writeFile(target, html)
  }

  /* ====================<index>==================== */
  await writeFile(
    join(DIST_DIR, 'index.html'),
    page(
      render(indexTpl, { CONTENT: homeContent }),
      { title: config.title, description: config.description, route: '/' },
      { currentLink: '/' },
    ),
  )

  /* ====================<404>==================== */
  const notFound = render(notFoundTpl, {
    HOME: '/',
  })
  await writeFile(
    join(DIST_DIR, '404.html'),
    page(
      notFound,
      {
        title: `页面不存在 - ${config.title}`,
        description: '你访问的页面可能已被移动、重命名，或地址有误。',
        route: '/404.html',
        robots: 'noindex, nofollow',
      },
      { currentLink: '/404.html' },
    ),
  )

  /* ====================<search>==================== */
  const corpus = docs.map((doc) => ({
    id: doc.id,
    title: (postsById.get(doc.id)?.title ?? doc.id),
    update: doc.update,
    text: toPlainText(doc.raw),
  }))
  await writeFile(join(DIST_DIR, 'assets', 'search.json'), JSON.stringify(corpus))

  /* ====================<seo>==================== */
  const routes = ['/', ...posts.map((post) => post.link)]
  const sitemap = sitemapXml(routes, config)
  if (sitemap) await writeFile(join(DIST_DIR, 'sitemap.xml'), sitemap)

  /* ====================<rss>==================== */
  const feed = rssXml(
    docs.map((doc) => ({
      title: postsById.get(doc.id)?.title ?? doc.id,
      link: postsById.get(doc.id)?.link ?? `/post/${doc.id}.html`,
      date: doc.update,
      description: toPlainText(doc.raw).slice(0, 200),
    })),
    config,
  )
  if (feed) await writeFile(join(DIST_DIR, 'rss.xml'), feed)

  /* ====================<assets>==================== */
  const cssFiles = [
    'common.css',
    'theme/color.css',
    'theme/ld.css',
    'content.css',
    'component/header.css',
    'component/post-toc.css',
    'component/sidebar.css',
    'component/post-nav.css',
    'component/post-meta.css',
    'component/tabs.css',
    'component/lightbox.css',
    'component/search.css',
    'component/footer.css',
    'component/back-to-top.css',
    'page/home.css',
    'page/404.css',
    'page/post.css',
  ]
  const katexCss = await readFile(join(KATEX_DIST, 'katex.min.css'), 'utf8')
  const cssParts = await Promise.all(cssFiles.map((file) => readFile(join(WEB_DIR, 'css', file), 'utf8')))
  await writeFile(join(DIST_DIR, 'assets', 'style.css'), [katexCss, ...cssParts].join('\n'))
  // 公式字体落在 assets/fonts，与 katex.min.css 里的相对路径一致
  await cp(join(KATEX_DIST, 'fonts'), join(DIST_DIR, 'assets', 'fonts'), { recursive: true })

  // 用户静态资源：.hp/public 下的内容原样落到 dist 根目录，点开头文件（如 .gitkeep）跳过
  const publicDir = join(PROJECT_ROOT, '.hp', 'public')
  const publicEntries = await readdir(publicDir).catch(() => [] as string[])
  for (const name of publicEntries) {
    if (name.startsWith('.')) continue
    await cp(join(publicDir, name), join(DIST_DIR, name), { recursive: true })
  }
  await copyFile(join(WEB_DIR, 'robots.txt'), join(DIST_DIR, 'robots.txt')).catch(() => {})

  await esbuild({
    entryPoints: [join(WEB_DIR, 'ts', 'main.ts')],
    outdir: join(DIST_DIR, 'assets'),
    entryNames: 'main',
    bundle: true,
    splitting: true,
    format: 'esm',
    target: 'es2020',
    minify: true,
    logLevel: 'silent',
  })

  console.log(
    `${label('build')} ${success(`生成 ${posts.length} 篇文章 + 首页 / 404`)} ${muted('→')} ${link(resolve(DIST_DIR))}`,
  )
}

const isMain = process.argv[1] ? resolve(process.argv[1]) === fileURLToPath(import.meta.url) : false
if (isMain) {
  build().catch((error) => {
    console.error(`${label('build')} ${fail('失败:')}`, error)
    process.exitCode = 1
  })
}
