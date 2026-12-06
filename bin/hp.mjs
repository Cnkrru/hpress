#!/usr/bin/env node
/* hp 命令入口：分发 init / dev / build / preview，TS 由 tsx 直接执行 */
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { tsImport } from 'tsx/esm/api'

const ENGINE_ROOT = fileURLToPath(new URL('..', import.meta.url))
const [command = 'help', ...args] = process.argv.slice(2)

const HELP = `hp <command> [options]

命令：
  init [dir]     初始化文档站项目，默认当前目录
  dev            启动开发服务器
  build          构建静态站点
  preview        预览已构建产物

选项：
  init --force   覆盖已存在的同名文件
  dev --no-open  不自动打开浏览器
  dev --no-watch 不监听文件变化
  -h, --help     显示帮助`

/*
 * fn:加载命令模块
 * des:用 tsx 动态导入 CLI 的 TS 实现并调用指定导出
 * type:private
 * param:file 脚本文件名；name 导出函数名
 * return：无
 */
const run = async (file, name) => {
  const module = await tsImport(
    pathToFileURL(join(ENGINE_ROOT, 'src', 'node', 'cli', file)).href,
    import.meta.url,
  )
  await module[name](args)
}

try {
  if (command === 'init') {
    await run('init.ts', 'init')
  } else if (command === 'dev') {
    await run('dev.ts', 'dev')
  } else if (command === 'build') {
    await run('build.ts', 'build')
  } else if (command === 'preview') {
    args.unshift('--no-watch')
    await run('dev.ts', 'dev')
  } else if (command === 'help' || command === '-h' || command === '--help') {
    console.log(HELP)
  } else {
    console.error(`未知命令：${command}\n`)
    console.log(HELP)
    process.exitCode = 1
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
