/* 开发服务器：构建后提供静态文件服务，监听 docs / src / .hp 变化并触发热刷新 */
import { exec } from 'node:child_process'
import { existsSync, watch } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { createServer, type ServerResponse } from 'node:http'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { build } from './build.ts'
import { fail, label, link, muted, success, warn } from '../utils/term.ts'

// 项目根取执行目录：在哪个项目里运行，就服务哪个项目的 dist
const PROJECT_ROOT = process.cwd()
const DIST = join(PROJECT_ROOT, 'dist')
const START_PORT = Number(process.env.PORT ?? 5173)

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
}

/* ====================<dev>==================== */
/*
 * fn:启动开发服务器
 * des:先构建一次，再起静态服务与 SSE 热刷新，按需监听项目文件变化并自动打开浏览器
 * type:public
 * param:args 命令行参数，支持 --no-watch 与 --no-open
 * return：无
 */
export const dev = async (args: string[] = process.argv.slice(2)): Promise<void> => {
  const watchMode = !args.includes('--no-watch')
  const openMode = !args.includes('--no-open')

  const clients = new Set<ServerResponse>()
  let building = false
  let pending = false

  /*
   * fn:通知刷新
   * des:向所有已连接的 SSE 客户端推送 reload 事件
   * type:private
   * param:无
   * return：无
   */
  const notify = () => {
    for (const client of clients) client.write('data: reload\n\n')
  }

  /*
   * fn:调度构建
   * des:构建进行中时只标记排队，否则执行构建，完成后通知刷新并处理排队变更
   * type:private
   * param:reason 变更原因
   * return：无
   */
  const schedule = (reason: string) => {
    if (building) {
      pending = true
      return
    }
    building = true
    console.log(`${label('dev')} ${warn(`变更: ${reason}`)}，重新构建…`)
    build()
      .then(() => {
        console.log(`${label('dev')} ${success('构建完成')}`)
        notify()
      })
      .catch((error) => {
        console.error(`${label('dev')} ${fail('构建失败:')}`, error)
      })
      .finally(() => {
        building = false
        if (pending) {
          pending = false
          schedule('排队变更')
        }
      })
  }

  await build()

  /* ====================<server>==================== */
  const server = createServer(async (request, response) => {
    const url = new URL(request.url ?? '/', 'http://localhost')

    if (url.pathname === '/__dev/events') {
      response.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-store',
        Connection: 'keep-alive',
      })
      response.write(': connected\n\n')
      clients.add(response)
      request.on('close', () => clients.delete(response))
      return
    }

    let pathname = decodeURIComponent(url.pathname)
    if (pathname.endsWith('/')) pathname += 'index.html'
    const file = resolve(DIST, `.${pathname}`)
    if (!file.startsWith(resolve(DIST))) {
      response.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' })
      response.end('403 Forbidden')
      return
    }

    /*
     * fn:定位文件
     * des:优先原路径，其次目录 index.html，最后无扩展名时补 .html
     * type:private
     * param:path 请求文件路径
     * return：命中的文件路径；未命中为 null
     */
    const locate = async (path: string): Promise<string | null> => {
      const candidates = [path]
      if (extname(path) === '') candidates.push(`${path}.html`)
      for (const candidate of candidates) {
        try {
          const info = await stat(candidate)
          if (info.isDirectory()) {
            const index = join(candidate, 'index.html')
            await stat(index)
            return index
          }
          return candidate
        } catch {
          // 继续尝试下一个候选
        }
      }
      return null
    }

    try {
      const target = await locate(file)
      if (!target) throw new Error('not found')
      let data = await readFile(target)
      if (extname(target) === '.html') {
        const html = data.toString('utf8')
        const script =
          "<script>(()=>{const es=new EventSource('/__dev/events');es.onmessage=(e)=>{if(e.data==='reload')location.reload()}})()</script>"
        data = Buffer.from(html.replace('</body>', `${script}</body>`))
      }
      response.writeHead(200, {
        'Content-Type': MIME[extname(target)] ?? 'application/octet-stream',
        'Cache-Control': 'no-store',
      })
      response.end(data)
    } catch {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
      response.end('404 Not Found')
    }
  })

  let port = START_PORT

  /*
   * fn:打开浏览器
   * des:按当前系统调用对应命令打开访问地址
   * type:private
   * param:url 访问地址
   * return：无
   */
  const openBrowser = (url: string) => {
    const command =
      process.platform === 'win32'
        ? `start "" "${url}"`
        : process.platform === 'darwin'
          ? `open "${url}"`
          : `xdg-open "${url}"`
    exec(command, (error) => {
      if (error) console.warn(`${label('dev')} ${warn(`无法自动打开浏览器，请手动访问 ${url}`)}`)
    })
  }

  server.once('listening', () => {
    const address = `http://localhost:${port}/`
    console.log(`${label('dev')} ${success('服务已启动')} ${link(address)}`)
    if (openMode) openBrowser(address)
  })

  const listen = () => {
    server.listen(port)
  }

  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      const busy = port
      port += 1
      console.log(`${label('dev')} ${warn(`端口 ${busy} 被占用，尝试 ${port}…`)}`)
      listen()
      return
    }
    throw error
  })
  listen()

  /* ====================<watch>==================== */
  if (watchMode) {
    let timer: NodeJS.Timeout | undefined
    const onChange = (reason: string) => {
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => schedule(reason), 120)
    }
    for (const dir of ['docs', 'src', '.hp']) {
      const target = join(PROJECT_ROOT, dir)
      if (!existsSync(target)) continue
      watch(target, { recursive: true }, (_event, filename) => {
        onChange(`${dir}/${filename ?? ''}`)
      })
    }
    console.log(`${label('dev')} ${muted('监听 docs / src / .hp，保存后自动重建并刷新页面')}`)
  }
}

const isMain = process.argv[1] ? resolve(process.argv[1]) === fileURLToPath(import.meta.url) : false
if (isMain) {
  dev().catch((error) => {
    console.error(`${label('dev')} ${fail('启动失败:')}`, error)
    process.exitCode = 1
  })
}
