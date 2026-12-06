/* 页面 SEO 字段、sitemap 与 RSS */
import type { ResolvedConfig } from '../../config/site.config.ts'
import type { SeoInput } from '../../type.node.ts'
import { escapeHtml } from '../utils/html.ts'
import { escapeXml } from '../utils/xml.ts'

/* 站内相对路径补成绝对地址：canonical 要求绝对 URL */
const absolute = (url: string, siteUrl: string): string => {
  if (!url || !siteUrl) return url
  try {
    return new URL(url, siteUrl).href
  } catch {
    return url
  }
}

/* ====================<seo>==================== */
/*
 * fn:生成 SEO 占位符
 * des:把标题、描述、路由归一为模板占位符；siteUrl 未配置时不下发 canonical
 * type:public
 * param:input SEO 输入；config 站点配置
 * return：占位符表
 */
export const seoValues = (input: SeoInput, config: ResolvedConfig): Record<string, string> => {
  const description = input.description ?? config.description
  const url = config.siteUrl ? `${config.siteUrl}${input.route}` : ''
  const image = absolute(input.image ?? config.ogImage, config.siteUrl)
  const imageAlt = input.imageAlt ?? config.ogImageAlt
  // 未配置分享图时整段不输出，避免空的 og:image / twitter:image
  const imageMeta = image
    ? [
        `<meta property="og:image" content="${escapeHtml(image)}">`,
        `<meta property="og:image:alt" content="${escapeHtml(imageAlt)}">`,
        `<meta name="twitter:image" content="${escapeHtml(image)}">`,
        `<meta name="twitter:image:alt" content="${escapeHtml(imageAlt)}">`,
      ].join('\n  ')
    : ''

  return {
    SITE_TITLE: escapeHtml(config.title),
    TITLE: escapeHtml(input.title),
    DESCRIPTION: escapeHtml(description),
    KEYWORDS: escapeHtml(config.keywords),
    ROBOTS: input.robots ?? 'index, follow',
    OG_TYPE: input.type ?? 'website',
    OG_LOCALE: 'zh_CN',
    IMAGE_META: imageMeta,
    TWITTER_CARD: image ? 'summary_large_image' : 'summary',
    TWITTER_TITLE: escapeHtml(input.title),
    TWITTER_DESCRIPTION: escapeHtml(description),
    CANONICAL_TAG: url ? `<link rel="canonical" href="${escapeHtml(url)}">` : '',
    FEED_LINK: config.siteUrl
      ? `<link rel="alternate" type="application/rss+xml" title="${escapeHtml(config.title)}" href="${escapeHtml(`${config.siteUrl}/rss.xml`)}">`
      : '',
    ARTICLE_META: input.extraMeta ?? '',
    JSON_LD: '',
  }
}

/* ====================<sitemap>==================== */
/*
 * fn:生成 sitemap
 * des:把站内路由拼成 absolute loc；siteUrl 未配置时返回空串，调用方跳过写入
 * type:public
 * param:routes 站内路由；config 站点配置
 * return：sitemap XML；未配置 siteUrl 时为空串
 */
export const sitemapXml = (routes: string[], config: ResolvedConfig): string => {
  if (!config.siteUrl) return ''
  const urls = routes
    .map((route) => `  <url><loc>${escapeXml(`${config.siteUrl}${route}`)}</loc></url>`)
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

/* ====================<rss>==================== */
/* 日期转 RFC 822：RSS 的 pubDate 只认这种格式 */
const rfc822 = (date: string): string => {
  if (!date) return ''
  const time = new Date(`${date}T00:00:00`)
  return Number.isNaN(time.getTime()) ? '' : time.toUTCString()
}

/*
 * fn:生成 RSS
 * des:文章按日期倒序拼成 RSS 2.0；siteUrl 未配置时返回空串，调用方跳过写入
 * type:public
 * param:items 文章摘要；config 站点配置
 * return：RSS XML；未配置 siteUrl 时为空串
 */
export const rssXml = (
  items: { title: string; link: string; date: string; description: string }[],
  config: ResolvedConfig,
): string => {
  if (!config.siteUrl) return ''

  const sorted = [...items].sort((a, b) => b.date.localeCompare(a.date))
  const lastBuildDate = rfc822(sorted.find((item) => item.date)?.date ?? '') || new Date().toUTCString()

  const entries = sorted
    .map((item) => {
      const url = `${config.siteUrl}${item.link}`
      const pubDate = rfc822(item.date)
      return [
        '    <item>',
        `      <title>${escapeXml(item.title)}</title>`,
        `      <link>${escapeXml(url)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(url)}</guid>`,
        pubDate ? `      <pubDate>${pubDate}</pubDate>` : '',
        `      <description>${escapeXml(item.description)}</description>`,
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n')
    })
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(config.title)}</title>
    <link>${escapeXml(`${config.siteUrl}/`)}</link>
    <description>${escapeXml(config.description)}</description>
    <language>zh-CN</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${escapeXml(`${config.siteUrl}/rss.xml`)}" rel="self" type="application/rss+xml"/>
${entries}
  </channel>
</rss>
`
}
