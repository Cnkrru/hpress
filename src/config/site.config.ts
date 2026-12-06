/*
 * 站点配置契约：类型 + 默认值 + defineConfig + 合并校验
 * 用户只写差异，构建入口负责合并成 ResolvedConfig 供编译管线使用。
 */

export type NavItem = { text: string; link: string }
export type HomeCard = { text: string; link: string; desc: string }

/*
 * 仓库外链：文章页「编辑」入口由此拼出 GitHub 地址
 * url 留空则文章页不渲染「编辑 / 历史」入口（避免死链）
 */
export type RepoConfig = {
  url?: string // owner/repo
  branch?: string // 默认 main
  docsDir?: string // 文档在仓库中的根目录，默认与顶层 docsDir 一致
}

/* 用户配置：除 title 外全部可选，只写与默认值的差异 */
export type HpConfig = {
  title: string
  description?: string
  keywords?: string
  siteUrl?: string // sitemap / canonical 的绝对地址
  ogImage?: string
  ogImageAlt?: string
  copyright?: string
  docsDir?: string // 内容目录，相对项目根，默认 docs
  maxDepth?: number // 扫盘最大层级，默认 6
  nav?: NavItem[] // 顶栏导航
  homeCards?: HomeCard[] // 首页分类卡片
  repo?: RepoConfig
}

/* 合并默认值、校验通过后的完整配置：构建管线共用 */
export type ResolvedConfig = {
  title: string
  description: string
  keywords: string
  siteUrl: string
  ogImage: string
  ogImageAlt: string
  copyright: string
  docsDir: string
  maxDepth: number
  nav: NavItem[]
  homeCards: HomeCard[]
  repo: { url: string; branch: string; docsDir: string }
}

export const defaultConfig: ResolvedConfig = {
  title: 'hello',
  description: '',
  keywords: '',
  siteUrl: '',
  ogImage: '',
  ogImageAlt: '',
  copyright: '',
  docsDir: 'docs',
  maxDepth: 6,
  nav: [],
  homeCards: [],
  repo: { url: '', branch: 'main', docsDir: '' },
}

/* 用户配置书写入口：仅做类型收窄，运行时原样返回 */
export const defineConfig = (config: HpConfig): HpConfig => config

/*
 * fn:合并配置
 * des:把用户配置与默认值合并，repo.docsDir 缺省跟随顶层 docsDir
 * type:public
 * param:raw 用户配置
 * return：完整配置
 */
export const resolveConfig = (raw: HpConfig): ResolvedConfig => {
  if (typeof raw.title !== 'string' || raw.title.trim() === '') {
    throw new Error('hp.config 缺少必填项 title（非空字符串）')
  }
  const docsDir = raw.docsDir ?? defaultConfig.docsDir
  const repo = { ...defaultConfig.repo, ...raw.repo }
  if (!repo.docsDir) repo.docsDir = docsDir
  return {
    title: raw.title,
    description: raw.description ?? defaultConfig.description,
    keywords: raw.keywords ?? defaultConfig.keywords,
    siteUrl: raw.siteUrl ?? defaultConfig.siteUrl,
    ogImage: raw.ogImage ?? defaultConfig.ogImage,
    ogImageAlt: raw.ogImageAlt ?? defaultConfig.ogImageAlt,
    copyright: raw.copyright ?? defaultConfig.copyright,
    docsDir,
    maxDepth: raw.maxDepth ?? defaultConfig.maxDepth,
    nav: raw.nav ?? defaultConfig.nav,
    homeCards: raw.homeCards ?? defaultConfig.homeCards,
    repo,
  }
}
