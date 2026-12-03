import type { OrderRow } from './db'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const ars = (n: number) => new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 }).format(n)

/** Simulador neutro que reemplaza al checkout mientras no haya credenciales cargadas. No cobra nada. */
export function demoPage(o: OrderRow) {
  const rows = o.quote.lines.map((l) => `<tr><td>${esc(l.title)}<small>${esc(l.detail)}</small></td><td>${ars(l.amount)}</td></tr>`).join('')
  const btn = (r: string, t: string, cls: string) => `<form method="post" action="/api/demo/pay?o=${o.id}&r=${r}"><button class="${cls}">${t}</button></form>`
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Simulador de pago</title><link rel="icon" href="/favicon.png">
<style>body{margin:0;font:15px/1.4 system-ui,sans-serif;background:#eef1f5;color:#11151c}main{max-width:460px;margin:6vh auto;background:#fff;border-radius:14px;padding:24px;box-shadow:0 10px 40px #0002}
.tag{display:inline-block;background:#fff3c4;color:#6b5100;border-radius:99px;padding:3px 10px;font-size:12px;font-weight:600}h1{font-size:22px;margin:12px 0 2px}p{margin:4px 0;color:#555}
table{width:100%;border-collapse:collapse;margin:16px 0}td{padding:8px 0;border-bottom:1px solid #eee;vertical-align:top}td:last-child{text-align:right;font-weight:600;white-space:nowrap}small{display:block;color:#888;font-size:12px}
.total{display:flex;justify-content:space-between;font-size:20px;font-weight:700;margin:8px 0 18px}form{margin:0}button{width:100%;border:0;border-radius:10px;padding:13px;font-size:15px;font-weight:700;cursor:pointer;margin-top:8px}
.ok{background:#1a7f37;color:#fff}.pend{background:#e9eef5;color:#223}.bad{background:#fff;color:#b42318;border:1px solid #f1c0bb}</style></head>
<body><main><span class="tag">MODO DEMO · no se cobra nada</span><h1>${esc(o.quote.title)}</h1><p>${esc(o.quote.event)}</p><p>Orden ${o.id} · ${esc(o.quote.paymentLabel)}${o.quote.installments > 1 ? ` · ${o.quote.installments} cuotas` : ''}</p>
<table>${rows}</table><div class="total"><span>Total</span><span>${ars(o.quote.total)}</span></div>
${btn('approved', o.quote.recurring ? 'Simular adhesión aprobada' : 'Simular pago aprobado', 'ok')}${btn('pending', 'Simular pago pendiente', 'pend')}${btn('rejected', 'Simular rechazo', 'bad')}
<p style="margin-top:16px;font-size:12px">Para cobrar de verdad, cargá las credenciales de Mercado Pago en el servidor (ver README). Esta pantalla desaparece sola.</p></main></body></html>`
}
