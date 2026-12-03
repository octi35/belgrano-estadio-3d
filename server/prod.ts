import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve } from 'node:path'
import { handle } from './api'

/** Servidor de producción: sirve el sitio compilado (dist/) y la API de pagos en el mismo dominio. */
const ROOT = resolve(process.env.STATIC_DIR || 'dist')
const PORT = Number(process.env.PORT || 3000)
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2',
}

if (!process.env.MP_ACCESS_TOKEN) console.warn('[pagos] sin MP_ACCESS_TOKEN: se usa el simulador (modo demo)')
if (!process.env.TICKET_SECRET) console.warn('[pagos] falta TICKET_SECRET: las entradas se firman con una clave de desarrollo')

createServer((req, res) => {
  if (req.url?.startsWith('/api/')) return void handle(process.env, req, res)
  const path = normalize(decodeURIComponent((req.url ?? '/').split('?')[0])).replace(/^([/\\])+/, '')
  let file = join(ROOT, path)
  if (!file.startsWith(ROOT) || !existsSync(file) || statSync(file).isDirectory()) file = join(ROOT, 'index.html')
  const ext = extname(file)
  res.writeHead(200, {
    'Content-Type': TYPES[ext] ?? 'application/octet-stream',
    'Cache-Control': file.includes(`${join(ROOT, 'assets')}`) ? 'public, max-age=31536000, immutable' : 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  })
  createReadStream(file).pipe(res)
}).listen(PORT, () => console.log(`Belgrano listo en http://localhost:${PORT}`))
