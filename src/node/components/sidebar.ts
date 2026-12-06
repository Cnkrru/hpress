/* 侧栏：由 docs/ 目录结构派生树，并输出静态 HTML */
import { escapeHtml } from '../utils/html.ts'
import type { SidebarNode } from '../../type.node.ts'

/* ====================<tree>==================== */
const collator = new Intl.Collator('zh-Hans-CN', { numeric: true, sensitivity: 'base' })

/*
 * fn:推导标题
 * des:常规取文件名末段；目录索引页 index.md 取目录名，避免侧栏出现多个字面量 index
 * type:public
 * param:id 相对 docs/ 去 .md 的文档 id
 * return：显示标题
 */
export const titleOf = (id: string): string => {
  const segs = id.split('/')
  const leaf = segs[segs.length - 1] ?? id
  if (leaf !== 'index') return leaf
  return segs[segs.length - 2] ?? leaf
}

/*
 * fn:派生侧栏树
 * des:按文档 id 的目录层级建分组，目录索引页挂成分组链接，同级目录在前文件在后
 * type:public
 * param:files 相对 docs/ 的 md 文件路径
 * return：侧栏树
 */
export const deriveSidebar = (files: string[]): SidebarNode[] => {
  const root: SidebarNode[] = []
  const folderMap = new Map<string, SidebarNode>()

  const ensureFolder = (prefix: string): SidebarNode => {
    const existed = folderMap.get(prefix)
    if (existed) return existed
    const node: SidebarNode = { text: prefix.slice(prefix.lastIndexOf('/') + 1), items: [] }
    folderMap.set(prefix, node)
    const slash = prefix.lastIndexOf('/')
    if (slash === -1) root.push(node)
    else ensureFolder(prefix.slice(0, slash)).items!.push(node)
    return node
  }

  const folderIndex = new Map<string, string>()

  for (const file of files) {
    const id = file.replace(/\.md$/, '')
    const segs = id.split('/')
    const leafName = segs.pop()!
    const prefix = segs.join('/')
    if (prefix) ensureFolder(prefix)

    if (leafName === 'index') {
      folderIndex.set(prefix, id)
      continue
    }

    const leaf: SidebarNode = { text: titleOf(id), link: `/post/${id}.html` }
    if (segs.length === 0) root.push(leaf)
    else ensureFolder(prefix).items!.push(leaf)
  }

  for (const [prefix, id] of folderIndex) {
    ensureFolder(prefix).link = `/post/${id}.html`
  }

  const sortNodes = (nodes: SidebarNode[]) => {
    nodes.sort((a, b) => {
      const rank = (n: SidebarNode) => (n.items ? 0 : 1)
      return rank(a) !== rank(b) ? rank(a) - rank(b) : collator.compare(a.text, b.text)
    })
    for (const node of nodes) {
      if (node.items) sortNodes(node.items)
    }
  }
  sortNodes(root)
  return root
}

/*
 * fn:展平侧栏树
 * des:DFS 收下所有带链接的节点，顺序即上下篇顺序
 * type:public
 * param:nodes 侧栏树
 * return：展平后的文章链接数组
 */
export const flattenSidebar = (nodes: SidebarNode[]): { id: string; title: string; link: string }[] => {
  const out: { id: string; title: string; link: string }[] = []
  const walk = (list: SidebarNode[]) => {
    for (const node of list) {
      if (node.link) {
        out.push({
          id: node.link.replace(/^\/post\//, '').replace(/\.html$/, ''),
          title: node.text,
          link: node.link,
        })
      }
      if (node.items && node.items.length > 0) walk(node.items)
    }
  }
  walk(nodes)
  return out
}

/* ====================<html>==================== */
const CARET = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>`

/*
 * fn:收集当前文章所在分支
 * des:把当前文章所有祖先分组的 key 收进集合，供默认展开
 * type:private
 * param:nodes 节点列表；ancestors 祖先 key；target 当前链接；out 结果集合
 * return：是否命中
 */
const collectActive = (
  nodes: SidebarNode[],
  ancestors: string[],
  target: string,
  out: Set<string>,
): boolean => {
  let hit = false
  for (const node of nodes) {
    const key = `${ancestors[ancestors.length - 1] ?? ''}/${node.text}`
    if (node.link === target) {
      for (const k of ancestors) out.add(k)
      if (node.items) out.add(key)
      hit = true
    }
    if (node.items && collectActive(node.items, [...ancestors, key], target, out)) hit = true
  }
  return hit
}

/*
 * fn:侧栏 HTML
 * des:递归输出分组与叶子；当前分支默认展开，其余折叠，叶子命中时加 on 类
 * type:public
 * param:tree 侧栏树；currentLink 当前页链接
 * return：侧栏 HTML
 */
export const sidebarHtml = (tree: SidebarNode[], currentLink: string): string => {
  const active = new Set<string>()
  collectActive(tree, [], currentLink, active)

  const walk = (nodes: SidebarNode[], ancestors: string[]): string =>
    nodes
      .map((node) => {
        const key = `${ancestors[ancestors.length - 1] ?? ''}/${node.text}`
        const isFolder = Array.isArray(node.items) && node.items.length > 0
        if (!isFolder) {
          const on = node.link === currentLink ? ' on' : ''
          return `<li class="sb-row"><a class="sb-link${on}" href="${escapeHtml(node.link ?? '/')}"><span class="sb-text">${escapeHtml(node.text)}</span></a></li>`
        }
        const open = active.has(key)
        const text = node.link
          ? `<a class="sb-text" href="${escapeHtml(node.link)}">${escapeHtml(node.text)}</a>`
          : `<span class="sb-text">${escapeHtml(node.text)}</span>`
        const children = walk(node.items!, [...ancestors, key])
        return `<li class="sb-row is-folder${open ? '' : ' collapsed'}"><div class="sb-folder-head${open ? ' open' : ''}" data-key="${escapeHtml(key)}">${text}<button class="sb-caret" type="button" aria-expanded="${open}" aria-label="${open ? '折叠' : '展开'} ${escapeHtml(node.text)}">${CARET}</button></div><ul class="sb-sub">${children}</ul></li>`
      })
      .join('')

  return walk(tree, [])
}
