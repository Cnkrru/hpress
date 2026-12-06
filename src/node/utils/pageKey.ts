/* 当前正在渲染的页面标识，构建期组件读取 */
let pageKey = 'home'

/* ====================<page>==================== */
/*
 * fn:读取页面标识
 * des:返回当前正在渲染的页面标识
 * type:public
 * param:无
 * return：页面标识
 */
export const getPageKey = (): string => pageKey

/*
 * fn:设置页面标识
 * des:写入当前正在渲染的页面标识，供构建期组件读取
 * type:public
 * param:key 页面标识
 * return：无
 */
export const setPageKey = (key: string): void => {
  pageKey = key
}
