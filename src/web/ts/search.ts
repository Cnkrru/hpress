/* 搜索：MiniSearch 索引、结果渲染与覆盖层搜索 */
import MiniSearch from 'minisearch'

type SearchDoc = { id: string; title: string; update: string; text: string }

/*
 * fn:切词
 * des:按非字母数字切分，中文额外补二元组，兼顾中英文检索
 * type:private
 * param:text 原文
 * return：词元数组
 */
const slicer = (text: string): string[] => {
  const words = String(text)
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
  const tokens = new Set(words)
  words.forEach((word) => {
    if (/[\u4e00-\u9fff]/.test(word) && word.length > 1) {
      for (let i = 0; i < word.length; i++) tokens.add(word.slice(i, i + 2))
    }
  })
  return [...tokens]
}

let searchIndex: MiniSearch<SearchDoc> | null = null
let searchLoading: Promise<void> | null = null

/*
 * fn:加载搜索索引
 * des:首次聚焦时拉取 search.json 并建立索引，失败时静默降级
 * type:private
 * param:无
 * return：无
 */
const ensureIndex = (): Promise<void> => {
  if (searchIndex) return Promise.resolve()
  if (searchLoading) return searchLoading
  searchLoading = (async () => {
    try {
      const response = await fetch('/assets/search.json')
      const docs = (await response.json()) as SearchDoc[]
      searchIndex = new MiniSearch<SearchDoc>({
        fields: ['title', 'text'],
        storeFields: ['id', 'title', 'update'],
        tokenize: slicer,
        searchOptions: { boost: { title: 3 }, fuzzy: 0.2, prefix: true, combineWith: 'OR' },
      })
      searchIndex.addAll(docs)
    } catch {
      searchIndex = null
    }
  })()
  return searchLoading
}

const escapeMap: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

/*
 * fn:高亮关键词
 * des:先转义再包 mark，避免把用户输入当 HTML
 * type:private
 * param:text 原文；keyword 关键词
 * return：高亮后的 HTML
 */
const highlight = (text: string, keyword: string): string => {
  const esc = (value: string) => value.replace(/[&<>"']/g, (c) => escapeMap[c] ?? c)
  const key = keyword.trim()
  if (!key) return esc(text)
  const index = text.toLowerCase().indexOf(key.toLowerCase())
  if (index === -1) return esc(text)
  return `${esc(text.slice(0, index))}<mark>${esc(text.slice(index, index + key.length))}</mark>${esc(text.slice(index + key.length))}`
}

/*
 * fn:渲染结果
 * des:把检索结果写入指定面板
 * type:private
 * param:panel 面板元素；keyword 关键词
 * return：无
 */
const renderResults = (panel: HTMLElement, keyword: string): void => {
  const empty = panel.querySelector<HTMLElement>('.search-empty')
  const list = panel.querySelector<HTMLElement>('.search-results')
  if (!list) return
  const results = searchIndex
    ? searchIndex.search(keyword).slice(0, 10).map((item) => ({
        id: String(item.id),
        title: item.title as string,
        update: item.update as string,
      }))
    : []
  list.innerHTML = results
    .map(
      (item) =>
        `<li><a class="search-item" href="/post/${encodeURI(item.id)}.html"><div class="search-item-title">${highlight(item.title, keyword)}</div><div class="search-item-desc">${highlight(item.update, keyword)}</div></a></li>`,
    )
    .join('')
  if (empty) empty.hidden = results.length > 0
}

/*
 * fn:绑定搜索框
 * des:聚焦时建索引，输入时检索，Esc 清空，Enter 打开首条
 * type:private
 * param:input 输入框；panel 结果面板；onEscape 关闭面板
 * return：无
 */
const wireSearch = (input: HTMLInputElement, panel: HTMLElement, onEscape: () => void): void => {
  const run = async () => {
    const keyword = input.value.trim()
    if (!keyword) {
      panel.classList.remove('open')
      const list = panel.querySelector<HTMLElement>('.search-results')
      if (list) list.innerHTML = ''
      const empty = panel.querySelector<HTMLElement>('.search-empty')
      if (empty) empty.hidden = false
      return
    }
    panel.classList.add('open')
    await ensureIndex()
    renderResults(panel, keyword)
  }
  input.addEventListener('focus', () => {
    void ensureIndex()
    if (input.value.trim()) void run()
  })
  input.addEventListener('input', () => void run())
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      input.value = ''
      panel.classList.remove('open')
      onEscape()
    }
    if (event.key === 'Enter') {
      const first = panel.querySelector<HTMLAnchorElement>('.search-item')
      if (first) location.href = first.href
    }
  })
}

/*
 * fn:初始化搜索
 * des:绑定搜索按钮、覆盖层与快捷键，按需加载索引
 * type:public
 * param:无
 * return：无
 */
export const initSearch = (): void => {
  const overlay = document.getElementById('search-overlay')
  const overlayPanel = document.getElementById('overlay-panel')
  const overlayInput = document.getElementById('overlay-search') as HTMLInputElement | null
  const trigger = document.getElementById('search-trigger')

  if (!overlay || !overlayPanel || !overlayInput) return

  /*
   * fn:打开搜索
   * des:显示覆盖层、锁定页面滚动并聚焦输入框
   * type:private
   * param:无
   * return：无
   */
  const openOverlay = (): void => {
    overlay.hidden = false
    document.body.style.overflow = 'hidden'
    trigger?.setAttribute('aria-expanded', 'true')
    overlayInput.focus()
    void ensureIndex()
  }

  /*
   * fn:关闭搜索
   * des:隐藏覆盖层并恢复页面滚动
   * type:private
   * param:无
   * return：无
   */
  const closeOverlay = (): void => {
    overlay.hidden = true
    document.body.style.overflow = ''
    trigger?.setAttribute('aria-expanded', 'false')
  }

  wireSearch(overlayInput, overlayPanel, closeOverlay)
  trigger?.addEventListener('click', openOverlay)
  document.getElementById('overlay-close')?.addEventListener('click', closeOverlay)
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) closeOverlay()
  })

  document.addEventListener('keydown', (event) => {
    const target = event.target as HTMLElement
    const typing = target.closest('input, textarea, [contenteditable="true"]')
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault()
      if (overlay.hidden) openOverlay()
      return
    }
    if (event.key === '/' && !typing) {
      event.preventDefault()
      if (overlay.hidden) openOverlay()
      return
    }
    if (event.key === 'Escape' && !overlay.hidden && !typing) closeOverlay()
  })
}
