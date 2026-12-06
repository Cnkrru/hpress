/* 构建期共享类型 */

export type Heading = {
  id: string
  text: string
  level: number
}

export type NavLink = {
  title: string
  link: string
}

/* 侧栏节点：text 显示名、link 可点入口、items 子项 */
export type SidebarNode = {
  text: string
  link?: string
  items?: SidebarNode[]
}

/* 一篇文档：编译期完成正文与元数据推导 */
export type Post = {
  id: string
  title: string
  link: string
  update: string
  headings: Heading[]
  content: string
  prev: NavLink | null
  next: NavLink | null
}

export type SeoInput = {
  title: string
  description?: string
  route: string
  robots?: string
  type?: string
  image?: string
  imageAlt?: string
  extraMeta?: string
}
