/* 终端输出样式：统一走 Node 内置 util.styleText，自动遵循 TTY 与 NO_COLOR */
import { styleText } from 'node:util'

/*
 * fn:模块标签
 * des:生成加粗青色的 [name] 前缀，用于区分 build / dev 等来源
 * type:public
 * param:name 标签名
 * return：带样式的标签字符串
 */
export const label = (name: string): string => styleText(['bold', 'cyan'], `[${name}]`)

/*
 * fn:成功文本
 * des:把文本渲染为绿色，用于构建完成等成功提示
 * type:public
 * param:text 待渲染文本
 * return：带样式的字符串
 */
export const success = (text: string): string => styleText('green', text)

/*
 * fn:警告文本
 * des:把文本渲染为黄色，用于端口占用、降级提示
 * type:public
 * param:text 待渲染文本
 * return：带样式的字符串
 */
export const warn = (text: string): string => styleText('yellow', text)

/*
 * fn:失败文本
 * des:把文本渲染为红色，用于错误提示
 * type:public
 * param:text 待渲染文本
 * return：带样式的字符串
 */
export const fail = (text: string): string => styleText('red', text)

/*
 * fn:次要文本
 * des:把文本渲染为灰色，用于路径、补充说明等弱化信息
 * type:public
 * param:text 待渲染文本
 * return：带样式的字符串
 */
export const muted = (text: string): string => styleText('gray', text)

/*
 * fn:链接文本
 * des:把文本渲染为加粗青色并加下划线，用于访问地址
 * type:public
 * param:text 待渲染文本
 * return：带样式的字符串
 */
export const link = (text: string): string => styleText(['bold', 'cyan', 'underline'], text)
