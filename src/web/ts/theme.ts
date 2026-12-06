/* 亮暗主题：切换 body 上的类并写入 localStorage */
type Ld = 'light' | 'dark'

/*
 * fn:设置亮暗
 * des:切换 body 上的 light / dark 类并写入 localStorage
 * type:private
 * param:ld 目标主题
 * return：无
 */
const setLd = (ld: Ld): void => {
  document.body.classList.remove('light', 'dark')
  document.body.classList.add(ld)
  localStorage.setItem('ld', ld)
}

/*
 * fn:初始化主题开关
 * des:绑定顶栏按钮，在亮暗之间切换
 * type:public
 * param:无
 * return：无
 */
export const initTheme = (): void => {
  document.getElementById('ld-btn')?.addEventListener('click', () => {
    setLd(document.body.classList.contains('light') ? 'dark' : 'light')
  })
}
