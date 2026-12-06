/* 代码复制：事件委托处理正文里的复制按钮 */

/*
 * fn:初始化代码复制
 * des:点击 .copy 按钮复制所在代码块文本，成功态保持 2 秒
 * type:public
 * param:无
 * return：无
 */
export const initCodeCopy = (): void => {
  document.querySelector('.content')?.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button.copy')
    if (!button) return
    const wrapper = button.closest('div[class*="language-"]')
    const text = wrapper?.querySelector('pre code')?.textContent ?? ''
    const done = () => {
      button.classList.add('copied')
      setTimeout(() => {
        button.classList.remove('copied')
        button.blur()
      }, 2000)
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(() => {})
      return
    }
    const area = document.createElement('textarea')
    area.value = text
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    document.execCommand('copy')
    document.body.removeChild(area)
    done()
  })
}
