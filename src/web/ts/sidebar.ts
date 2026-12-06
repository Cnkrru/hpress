/* 侧栏：移动端抽屉与目录分组折叠 */

/*
 * fn:开关侧栏抽屉
 * des:桌面端侧栏常驻，此处只服务 ≤1024px 的拉开/收起
 * type:private
 * param:open 是否打开
 * return：无
 */
const toggleDrawer = (open: boolean): void => {
  if (open) {
    const panel = document.getElementById('local-toc-panel')
    if (panel) panel.hidden = true
    document.getElementById('local-toc-btn')?.setAttribute('aria-expanded', 'false')
  }
  document.getElementById('post-sidebar')?.classList.toggle('open', open)
  document.getElementById('sidebar-mask')?.classList.toggle('show', open)
  document.body.classList.toggle('drawer-open', open)
}

/*
 * fn:初始化侧栏
 * des:绑定汉堡、遮罩、链接关闭与分组折叠
 * type:public
 * param:无
 * return：无
 */
export const initSidebar = (): void => {
  document.getElementById('hamburger')?.addEventListener('click', () => toggleDrawer(true))
  document.getElementById('local-menu')?.addEventListener('click', () => toggleDrawer(true))
  document.getElementById('sb-close')?.addEventListener('click', () => toggleDrawer(false))
  document.getElementById('sidebar-mask')?.addEventListener('click', () => toggleDrawer(false))
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') toggleDrawer(false)
  })
  document.getElementById('post-sidebar')?.addEventListener('click', (event) => {
    if ((event.target as HTMLElement).closest('.sb-link')) toggleDrawer(false)
  })

  // 分组折叠：整行可点，标题有链接时点标题是导航
  document.getElementById('sb-tree')?.addEventListener('click', (event) => {
    const head = (event.target as HTMLElement).closest<HTMLElement>('.sb-folder-head')
    if (!head) return
    if ((event.target as HTMLElement).closest('a')) return
    const row = head.closest<HTMLElement>('.sb-row')
    if (!row) return
    const collapsed = row.classList.toggle('collapsed')
    head.classList.toggle('open', !collapsed)
    head.querySelector('.sb-caret')?.setAttribute('aria-expanded', String(!collapsed))
  })
}
