/* 灯箱：原生 dialog 放大正文图片 */

/*
 * fn:初始化灯箱
 * des:创建 dialog，点击正文图片放大展示，点击遮罩或按 Esc 关闭
 * type:public
 * param:无
 * return：无
 */
export const initLightbox = (): void => {
  const content = document.querySelector('.content')
  if (!content) return

  const dialog = document.createElement('dialog')
  dialog.className = 'lightbox'
  const image = document.createElement('img')
  image.className = 'lightbox-img'
  image.alt = ''
  dialog.appendChild(image)
  document.body.appendChild(dialog)

  for (const img of content.querySelectorAll<HTMLImageElement>('img')) {
    img.addEventListener('click', () => {
      image.src = img.src
      image.alt = img.alt
      dialog.showModal()
    })
  }

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close()
  })
}
