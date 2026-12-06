/* 运行期入口：按模块初始化主题、侧栏、目录、复制、搜索、回顶与灯箱 */
import { initBackTop } from './backTop.ts'
import { initCodeCopy } from './copy.ts'
import { initLightbox } from './lightbox.ts'
import { initSearch } from './search.ts'
import { initSidebar } from './sidebar.ts'
import { initTheme } from './theme.ts'
import { initToc } from './toc.ts'

initTheme()
initSidebar()
initToc()
initCodeCopy()
initSearch()
initBackTop()
initLightbox()
