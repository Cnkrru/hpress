/* 模板占位符替换 */

/* ====================<template>==================== */
/*
 * fn:渲染模板
 * des:单次正则替换占位符，正文先插入也不会被后续占位符误伤
 * type:public
 * param:template 模板文本；values 占位符表
 * return：替换后的文本
 */
export const render = (template: string, values: Record<string, string>): string =>
  template.replace(/\{\{([A-Z0-9_]+)\}\}/g, (_, key: string) => values[key] ?? '')
