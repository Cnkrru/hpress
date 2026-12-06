/*
 * 分节面板共享管道（不是组件插件，只被 compare 复用）
 *
 * compare 在 ::: 容器内用 `@tab 栏标题` 分节（与 @mdit/plugin-tab 的 tabs 同一套分节约定，
 * 但 compare 是对照布局、不是选项卡，所以走自研渲染）。
 * 分节切分、空块告警、面板分组导航三处逻辑收敛在这里；
 * 面板本体（HTML 模板与正文渲染方式）仍留在 compare 插件文件里。
 */
import type { PluginContext } from './base.ts'

// 单个面板：标签名 + 正文
export type Panel = { name: string; body: string }

// 分节标记：行首 @tab 后跟标签名；用 [ \t] 而非 \s，避免 \s 把换行也吞进标记行
const PANEL_MARK = /^@tab[ \t]+(.+?)[ \t]*$/m

/* 当前页标识与页内组序号：换页即归零。
 * 不掺入跨页累计值 —— 文章处理顺序一变（readdirSync 不保证顺序），
 * 产物里的 id 就会跟着变，构建结果不再逐字节可复现 */
let pageKey = ''
let groupSeq = 0

/* ====================<html-template>==================== */

// 选项卡：radio 嵌进 label，首项默认选中；label 文本由调用方转义后传入。
// 每块 label 紧跟自己的面板，切页只需 `label:has(input:checked) + .tabs-panel`，
// 无需按 `-0`…`-7` 下标枚举，tab 数量无上限
const PANEL_TAB = (group: string, index: number, label: string): string => `
    <label class="tabs-tab"><input type="radio" id="${group}-${index}" name="${group}"${index === 0 ? ' checked' : ''}>${label}</label>`

/* ====================<shared-pipeline>==================== */

/*
 * fn:切分面板
 * des:按 `@tab 标签名` 把块内内容切成面板，每节从标记行到下个标记行；首个标记前内容丢弃，无标记时告警并返回空数组
 * type:public
 * param:content 块内正文，componentName 组件名（告警用）
 * return：面板数组
 */
export const splitPanels = (content: string, componentName: string): Panel[] => {
  const parts = content.split(PANEL_MARK).slice(1)
  const panels: Panel[] = []
  for (let i = 0; i + 1 < parts.length; i += 2) {
    panels.push({ name: (parts[i] ?? '').trim(), body: (parts[i + 1] ?? '').trim() })
  }
  if (panels.length === 0) {
    console.warn(`[WARN]:${componentName} 代码块内未找到任何 @tab 标签名 分节，已按空块跳过`)
  }
  return panels
}

/*
 * fn:分配面板组
 * des:按当前页分配同页唯一的面板组名并生成每块选项卡，换页即归零；组名用「前缀 + 本页第 N 组」避免多组 radio 同名互串
 * type:public
 * param:ctx 插件上下文，prefix 组名前缀，panels 面板列表
 * return：组名与逐块 label HTML
 */
export const panelTabs = (
  ctx: PluginContext,
  prefix: string,
  panels: Panel[],
): { group: string; labels: string[] } => {
  if (ctx.pageKey !== pageKey) {
    pageKey = ctx.pageKey
    groupSeq = 0
  }
  groupSeq += 1
  const group = `${prefix}-${groupSeq}`
  const esc = ctx.escapeHtml
  const labels = panels.map((p, i) => PANEL_TAB(group, i, esc(p.name)))
  return { group, labels }
}
