// Corre una batería de pruebas contra el sitio en marcha (npm run dev) con Chrome instalado.
// Uso: npm run test:ux   (BASE_URL y CHROME_PATH se pueden cambiar por variable de entorno)
const { chromium } = require('playwright-core')
const BASE = process.env.BASE_URL || 'http://localhost:5173'
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
;(async () => {
  const b = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
  const page = await b.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(15000)
  const errs = []
  page.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 200)))
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)))
  const h = { page, go: async (u) => { await page.goto('about:blank'); await page.goto(`${BASE}/#/${u}`) }, wait: (ms) => page.waitForTimeout(ms), E: (f, a) => page.evaluate(f, a) }
  const R = await require(require('path').resolve(process.argv[2]))(h)
  for (const r of R) console.log(`${r.ok ? '✔' : '✘'} ${r.name}${r.detail ? ' · ' + r.detail : ''}`)
  console.log(`\n${R.filter((r) => r.ok).length}/${R.length} pruebas OK · errores de consola: ${errs.length ? [...new Set(errs)].join(' | ') : 'ninguno'}`)
  await b.close()
  process.exit(R.every((r) => r.ok) && !errs.length ? 0 : 1)
})()
