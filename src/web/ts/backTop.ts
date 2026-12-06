/* 返回顶部：阅读进度环与回顶按钮 */

/*
 * fn:初始化返回顶部
 * des:滚动时更新进度环，点击按钮平滑回到顶部
 * type:public
 * param:无
 * return：无
 */
export const initBackTop = (): void => {
  const backTop = document.getElementById('back-top')
  const progress = backTop?.querySelector<HTMLElement>('.progress')

  /*
   * fn:更新阅读进度
   * des:把可滚区域进度写成 --progress 角度，驱动 conic-gradient 进度环
   * type:private
   * param:无
   * return：无
   */
  const updateProgress = (): void => {
    if (!progress) return
    const total = document.documentElement.scrollHeight - window.innerHeight
    const ratio = total > 0 ? Math.min(1, window.scrollY / total) : 0
    progress.style.setProperty('--progress', `${ratio * 360}deg`)
  }

  window.addEventListener('scroll', updateProgress, { passive: true })
  updateProgress()

  backTop?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  })
}
