import type { Connect, Plugin, ViteDevServer, PreviewServer } from 'vite'
import { scanRepository } from './server/scan'

// Local-only API surface served by Vite's own Node process during dev/preview.
// No external network calls, no auth — repository contents never leave the machine.

function sendJson(res: Parameters<Connect.NextHandleFunction>[1], status: number, body: unknown) {
  const payload = JSON.stringify(body)
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(payload)
}

function handleApi(req: Connect.IncomingMessage, res: Parameters<Connect.NextHandleFunction>[1]): boolean {
  const url = new URL(req.url ?? '', 'http://localhost')
  if (!url.pathname.startsWith('/api/')) return false

  if (url.pathname === '/api/info') {
    sendJson(res, 200, { cwd: process.cwd(), name: 'pulse' })
    return true
  }

  if (url.pathname === '/api/scan') {
    const target = url.searchParams.get('path') ?? process.cwd()
    try {
      const result = scanRepository(target)
      if ('error' in result) {
        sendJson(res, 400, result)
      } else {
        sendJson(res, 200, result)
      }
    } catch (err) {
      sendJson(res, 500, { error: err instanceof Error ? err.message : 'Unknown scan error' })
    }
    return true
  }

  sendJson(res, 404, { error: `Unknown endpoint: ${url.pathname}` })
  return true
}

export function pulseApiPlugin(): Plugin {
  const middleware: Connect.NextHandleFunction = (req, res, next) => {
    try {
      if (!handleApi(req, res)) next()
    } catch (err) {
      sendJson(res, 500, { error: err instanceof Error ? err.message : 'Unknown error' })
    }
  }

  return {
    name: 'pulse-api',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(middleware)
    },
    configurePreviewServer(server: PreviewServer) {
      server.middlewares.use(middleware)
    },
  }
}
