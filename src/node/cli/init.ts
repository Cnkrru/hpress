/* 项目初始化：生成用户侧最小站点，引擎仍由 @nkrru/hpress 包提供 */
import { readFileSync } from 'node:fs'
import { mkdir, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, join, resolve } from 'node:path'

import { label, link, muted, success } from '../utils/term.ts'

// 生成项目里的依赖版本跟随引擎自身版本，避免手写后忘记同步
const ENGINE_VERSION = (
  JSON.parse(readFileSync(new URL('../../../package.json', import.meta.url), 'utf8')) as { version: string }
).version

// 默认站点图标随引擎分发，init 时写入新项目的 .hp/public
const DEFAULT_ICON = readFileSync(new URL('../../../.hp/public/favicon.ico', import.meta.url))
const DEFAULT_ICON_SVG = readFileSync(new URL('../../../.hp/public/favicon.svg', import.meta.url))

/* ====================<template>==================== */
// 包名只允许小写字母、数字与 . _ -，其余字符收敛为连字符
const toPackageName = (raw: string): string =>
  raw
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^[-_.]+|[-_.]+$/g, '') || 'hpress-docs'

// 站点配置：生成完整默认值，用户按需删改，构建期读取
const configTemplate = (): string => `/* 站点配置：docs/ 目录即站点，按需修改，未写的字段使用默认值 */
export default {
  // 站点信息
  title: '我的文档',
  description: '一句话站点简介',
  keywords: '',
  copyright: '',
  siteUrl: '',

  // 社交分享：留空不输出 og:image / twitter:image
  ogImage: '',
  ogImageAlt: '',

  // 内容目录
  docsDir: 'docs',
  maxDepth: 6,

  // 顶栏导航
  nav: [
    { text: '首页', link: '/' },
  ],

  // 首页分类卡片（当前版本未消费）
  homeCards: [],

  // 仓库外链：url 留空时文章页隐藏「编辑」入口
  repo: { url: '', branch: 'main', docsDir: '' },
}
`

// 首页正文：顶层 index.md 即路由 /
const indexTemplate = (): string => `# 我的文档

欢迎使用 Hpress。\`docs/\` 目录即站点，保存 Markdown 即可生成页面。

::: tip 开始写作
新建或编辑 \`docs/\` 下的 Markdown 文件，\`npm run dev\` 会自动重建并刷新页面。
:::
`

// 项目清单：只依赖 @nkrru/hpress，脚本直接调用 hp
const packageTemplate = (name: string): string =>
  `${JSON.stringify(
    {
      name,
      private: true,
      type: 'module',
      scripts: {
        dev: 'hp dev',
        build: 'hp build',
        preview: 'hp preview',
      },
      devDependencies: {
        '@nkrru/hpress': `^${ENGINE_VERSION}`,
      },
    },
    null,
    2,
  )}\n`

interface InitFile {
  path: string
  content: string | Buffer
}

/*
 * fn:生成文件清单
 * des:收敛初始化会写入的全部文件，目录层级由路径表达
 * type:private
 * param:name 包名
 * return：文件数组
 */
const filesOf = (name: string): InitFile[] => [
  { path: 'package.json', content: packageTemplate(name) },
  { path: '.hp/hp.config.ts', content: configTemplate() },
  { path: '.hp/public/favicon.ico', content: DEFAULT_ICON },
  { path: '.hp/public/favicon.svg', content: DEFAULT_ICON_SVG },
  { path: 'docs/index.md', content: indexTemplate() },
  { path: '.gitignore', content: 'node_modules/\ndist/\n' },
]

/* ====================<init>==================== */
/*
 * fn:初始化项目
 * des:在目标目录写入配置、内容目录、静态资源目录与 package.json，已存在文件时需 --force
 * type:public
 * param:args 命令行参数，支持 [dir] 与 --force
 * return：无
 */
export const init = async (args: string[]): Promise<void> => {
  const force = args.includes('--force')
  const target = args.find((arg) => !arg.startsWith('-')) ?? '.'
  const root = resolve(process.cwd(), target)
  const name = toPackageName(basename(root))
  const files = filesOf(name)

  const conflicts: string[] = []
  for (const file of files) {
    const existed = await stat(join(root, file.path)).then(() => true).catch(() => false)
    if (existed) conflicts.push(file.path)
  }
  if (conflicts.length > 0 && !force) {
    throw new Error(`目标目录已存在文件：${conflicts.join('、')}（使用 --force 覆盖）`)
  }

  for (const file of files) {
    const targetFile = join(root, file.path)
    await mkdir(dirname(targetFile), { recursive: true })
    await writeFile(targetFile, file.content)
  }

  console.log(`${label('init')} ${success('项目已创建')} ${link(root)}`)
  for (const file of files) console.log(`  ${muted('+')} ${file.path}`)
  const cd = target === '.' ? '' : `cd ${target} && `
  console.log(`${label('init')} ${muted(`下一步：${cd}npm install && npm run dev`)}`)
}
