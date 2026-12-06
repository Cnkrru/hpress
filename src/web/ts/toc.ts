/* 目录：右侧章节高亮、点击跳转与移动端目录面板 */

/*
 * fn:初始化目录
 * des:监听标题可视状态同步选中态，绑定目录按钮与移动端面板
 * type:public
 * param:无
 * return：无
 */
export const initToc = (): void => {
  const tocButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-toc]'))
  const headings = Array.from(
    document.querySelectorAll<HTMLElement>('.content h1, .content h2, .content h3, .content h4, .content h5, .content h6'),
  )

  /*
   * fn:高亮当前章节
   * des:同步右侧目录与移动端目录的选中态
   * type:private
   * param:id 章节锚点
   * return：无
   */
  const activeToc = (id: string): void => {
    for (const button of tocButtons) {
      button.classList.toggle('toc-item-on', button.classList.contains('toc-item') && button.dataset.toc === id)
      if (button.classList.contains('toc-item')) continue
      button.classList.toggle('lp-on', button.dataset.toc === id)
    }
  }

  if (headings.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) activeToc(entry.target.id)
        }
      },
      { rootMargin: '0px 0px -80% 0px', threshold: 0 },
    )
    for (const heading of headings) if (heading.id) observer.observe(heading)
  }

  /*
   * fn:跳转章节
   * des:平滑滚动到标题并让锚点避开吸顶栏
   * type:private
   * param:id 章节锚点
   * return：无
   */
  const jumpTo = (id: string): void => {
    const target = document.getElementById(id)
    if (!target) return
    target.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  for (const button of tocButtons) {
    button.addEventListener('click', () => {
      const id = button.dataset.toc
      if (id) jumpTo(id)
      const panel = document.getElementById('local-toc-panel')
      if (panel && button.classList.contains('ln-item')) {
        panel.hidden = true
        document.getElementById('local-toc-btn')?.setAttribute('aria-expanded', 'false')
      }
    })
  }

  document.getElementById('local-toc-btn')?.addEventListener('click', (event) => {
    event.stopPropagation()
    const panel = document.getElementById('local-toc-panel')
    if (!panel) return
    const open = panel.hidden
    panel.hidden = !open
    ;(event.currentTarget as HTMLElement).setAttribute('aria-expanded', String(open))
  })

  document.addEventListener('click', (event) => {
    const panel = document.getElementById('local-toc-panel')
    if (!panel || panel.hidden) return
    if ((event.target as HTMLElement).closest('.local-nav')) return
    panel.hidden = true
    document.getElementById('local-toc-btn')?.setAttribute('aria-expanded', 'false')
  })
}
