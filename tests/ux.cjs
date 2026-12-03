// Batería de pruebas de UX/UI: recorre el sitio como un usuario. Requiere npm run dev y Chrome. Uso: npm run test:ux
const fs = require('fs')
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')

module.exports = async ({ page, go, wait, E }) => {
  const R = []
  const t = async (name, fn) => {
    const t0 = Date.now()
    try {
      const detail = await fn()
      R.push({ ok: true, name, ms: Date.now() - t0, detail })
    } catch (e) {
      R.push({ ok: false, name, ms: Date.now() - t0, detail: String(e.message || e).slice(0, 220) })
    }
  }
  const expect = (cond, msg) => {
    if (!cond) throw new Error(msg)
  }
  const overflow = () => E(() => { const m = document.querySelector('main')?.parentElement; return m ? m.scrollWidth - m.clientWidth : 0 })
  const ROUTES = ['', 'noticias', 'futbol/masculino', 'futbol/femenino', 'futbol/fixture', 'futbol/formativas', 'futbol/escuelas', 'club/historia', 'club/autoridades', 'club/instalaciones', 'club/comunidad', 'club/contacto', 'polideportivo', 'socios', 'socios/experiencias', 'socios/filiales', 'socios/panel', 'mi-cuenta', 'no-existe']

  // 1. todas las páginas cargan, tienen título y no desbordan (escritorio y celular)
  for (const [w, h, tag] of [[1440, 900, 'PC'], [390, 844, 'celular']]) {
    await page.setViewportSize({ width: w, height: h })
    await t(`Rutas en ${tag}: título y sin scroll horizontal`, async () => {
      const bad = []
      for (const r of ROUTES) {
        await go(r)
        await wait(r === '' ? 2500 : 1100)
        const h1 = await page.locator('main h1, h1').first().innerText().catch(() => '')
        const o = await overflow()
        if (!h1 && r !== '') bad.push(`${r || 'inicio'}: sin h1`)
        if (o > 2) bad.push(`${r || 'inicio'}: desborda ${o}px`)
      }
      expect(!bad.length, bad.join('; '))
      return `${ROUTES.length} rutas OK`
    })
  }
  await page.setViewportSize({ width: 1440, height: 900 })

  // 2. navegación
  await t('Menú principal lleva a cada sección', async () => {
    await go('')
    await wait(1500)
    for (const l of ['Fútbol', 'El Club', 'Polideportivo', 'Socios', 'Noticias']) {
      await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: l, exact: true }).click()
      await wait(700)
      const h = await E(() => location.hash)
      expect(h.length > 2, `${l} no navegó`)
    }
    return 'ok'
  })
  await t('Menú de celular abre y cierra', async () => {
    await page.setViewportSize({ width: 390, height: 844 })
    await go('socios')
    await wait(900)
    await page.getByRole('button', { name: 'Menú' }).click()
    await wait(300)
    const n = await page.getByRole('navigation', { name: 'Principal, celular' }).count()
    expect(n === 1, 'no abrió')
    await page.getByRole('navigation', { name: 'Principal, celular' }).getByRole('link', { name: 'Fútbol', exact: true }).click()
    await wait(500)
    expect((await page.getByRole('navigation', { name: 'Principal, celular' }).count()) === 0, 'no se cerró al navegar')
    await page.setViewportSize({ width: 1440, height: 900 })
    return 'ok'
  })

  // 3. estadio
  await t('Estadio carga y responde (fps)', async () => {
    await go('estadio')
    await wait(10000)
    const fps = await E(() => new Promise((r) => { let n = 0; const t0 = performance.now(); const f = () => { n++; performance.now() - t0 < 3000 ? requestAnimationFrame(f) : r(Math.round(n / 3)) }; f() }))
    expect(fps >= 24, `solo ${fps} fps`)
    return `${fps} fps`
  })
  await t('Vistas TV / Tribuna / Cancha / Aérea mueven la cámara', async () => {
    const pos = []
    for (const v of ['Tribuna', 'Cancha', 'Aérea', 'TV']) {
      await page.getByRole('button', { name: v, exact: true }).click()
      await wait(2600)
      pos.push(await E(() => window.__cam.camera.position.toArray().map((x) => Math.round(x))))
    }
    const uniq = new Set(pos.map((p) => p.join(',')))
    expect(uniq.size === 4, 'alguna vista no cambió: ' + JSON.stringify(pos))
    return pos.map((p) => p.join(',')).join(' | ')
  })
  await t('Panel se oculta y vuelve', async () => {
    await page.getByRole('button', { name: 'Ocultar panel' }).click()
    await wait(300)
    expect((await page.locator('aside').count()) === 0, 'no se ocultó')
    await page.getByRole('button', { name: /Entradas y precios/ }).click()
    await wait(300)
    expect((await page.locator('aside').count()) === 1, 'no volvió')
    return 'ok'
  })
  await t('Cambiar de partido actualiza precios', async () => {
    const before = await page.locator('aside').innerText()
    await page.selectOption('#match', 'central')
    await wait(500)
    const after = await page.locator('aside').innerText()
    expect(before !== after, 'el panel no cambió')
    await page.selectOption('#match', 'barracas')
    return 'ok'
  })
  await t('Comparador abre y cierra con Escape', async () => {
    await page.getByRole('button', { name: 'Comparar', exact: true }).click()
    await wait(700)
    expect((await page.getByRole('dialog').count()) === 1, 'no abrió')
    await page.keyboard.press('Escape')
    await wait(500)
    expect((await page.getByRole('dialog').count()) === 0, 'Escape no lo cerró')
    return 'ok'
  })
  await t('Tocar una tribuna en el panel la enfoca y se puede volver', async () => {
    await page.locator('aside').getByRole('button', { name: /Cuellar Alta/ }).click()
    await wait(2500)
    const s = await E(() => window.__store.getState())
    expect(s.sectorId === 'cuellaralta' && s.phase === 'stand', `quedó en ${s.phase}/${s.sectorId}`)
    await E(() => window.__store.getState().backToOverview())
    await wait(1500)
    return 'ok'
  })

  // 4. compra completa con butaca numerada (Súper Celeste, abono)
  await t('Butaca numerada (abono anual): elige butaca y explica que se paga en sede', async () => {
    await E(() => { const s = window.__store.getState(); s.setMode('abono'); s.focusSector('superceleste') })
    await wait(4500)
    for (const [x, y] of [[940, 440], [1020, 470], [860, 430], [1100, 450], [900, 480], [980, 520], [1060, 400]]) {
      await page.mouse.click(x, y)
      await wait(250)
      if (await E(() => window.__store.getState().people.length)) break
    }
    const n = await E(() => window.__store.getState().people.length)
    expect(n > 0, 'no se pudo elegir butaca con clic')
    await E(() => window.__store.getState().goCheckout())
    await wait(700)
    const btn = page.getByRole('button', { name: 'Pagar con Mercado Pago' })
    const anual = (await btn.count()) && (await btn.isDisabled())
    // Súper Celeste es anual (solo sede): el botón debe estar deshabilitado y explicarlo
    const text = await page.locator('.glass').filter({ hasText: 'Confirmá tu compra' }).innerText()
    expect(anual && /sede|teléfono/.test(text), 'el abono anual debería explicar que se paga en sede')
    await E(() => window.__store.getState().reset())
    await wait(800)
    return `butacas: ${n}; anual bloqueado y explicado`
  })
  await t('Compra por partido: validación y pago aprobado', async () => {
    await E(() => { const s = window.__store.getState(); s.setMode('partido'); s.setMatch('barracas'); s.focusSector('preferencial') })
    await wait(3000)
    await E(() => { const s = window.__store.getState(); if (!s.people.length) s.addPerson(); s.goCheckout() })
    await wait(700)
    const btn = page.getByRole('button', { name: 'Pagar con Mercado Pago' })
    await page.getByLabel(/Nombre y apellido/).fill('Prueba UX')
    await page.getByLabel(/Email/).fill('mal-email')
    expect(await btn.isDisabled(), 'acepta email inválido')
    await page.getByLabel(/Email/).fill('ux@ejemplo.com')
    expect(!(await btn.isDisabled()), 'no habilita con datos válidos')
    await btn.click()
    await page.waitForURL(/demo\/pay/, { timeout: 15000 })
    await page.getByRole('button', { name: /aprobado/ }).click()
    await page.waitForURL(/#\/pago\//, { timeout: 15000 })
    await wait(2500)
    const h = await page.locator('h1').first().innerText()
    const qr = await page.locator('main svg').count()
    expect(/APROBADO/i.test(h) && qr > 0, `estado: ${h}, qr: ${qr}`)
    return `${h} · ${qr} QR`
  })
  await t('Pago rechazado muestra cómo seguir', async () => {
    await go('estadio')
    await wait(6000)
    await E(() => { const s = window.__store.getState(); s.setMode('partido'); s.focusSector('preferencial') })
    await wait(2500)
    await E(() => { const s = window.__store.getState(); if (!s.people.length) s.addPerson(); s.goCheckout() })
    await wait(600)
    await page.getByLabel(/Nombre y apellido/).fill('Prueba UX')
    await page.getByLabel(/Email/).fill('ux@ejemplo.com')
    await page.getByRole('button', { name: 'Pagar con Mercado Pago' }).click()
    await page.waitForURL(/demo\/pay/, { timeout: 15000 })
    await page.getByRole('button', { name: /rechazo/ }).click()
    await page.waitForURL(/#\/pago\//)
    await wait(2000)
    const h = await page.locator('h1').first().innerText()
    const retry = await page.getByRole('link', { name: /Intentar de nuevo/ }).count()
    expect(/RECHAZADO/i.test(h) && retry, `estado ${h}, reintento ${retry}`)
    return h
  })

  // 5. cuenta y emails
  await t('Mi cuenta: link por email, sesión y compras', async () => {
    await go('mi-cuenta')
    await wait(1200)
    await page.fill('#acc-email', 'ux@ejemplo.com')
    await page.getByRole('button', { name: 'Enviarme el link' }).click()
    await wait(1200)
    const dir = require('path').resolve('server-data/outbox')
    const f = fs.readdirSync(dir).sort().reverse()[0]
    const link = /http:\/\/[^"]*auth\/verify\?t=[^"]*/.exec(fs.readFileSync(dir + '/' + f, 'utf8'))[0]
    await page.goto(link)
    await wait(2000)
    const txt = await page.locator('main').innerText()
    expect(/ux@ejemplo\.com/.test(txt) && /Prueba|Activación/.test(txt), 'no muestra la compra')
    await page.getByRole('button', { name: 'Cerrar sesión' }).click()
    await wait(800)
    expect((await page.locator('#acc-email').count()) === 1, 'no cerró sesión')
    return 'ok'
  })
  await t('Cuota online: débito avisa email de Mercado Pago', async () => {
    await go('socios')
    await wait(1200)
    await page.locator('#pagar').scrollIntoViewIfNeeded()
    const txt = await page.locator('#pagar').innerText()
    expect(/mismo email de tu cuenta de Mercado Pago/.test(txt), 'falta el aviso')
    return 'ok'
  })
  await t('Newsletter: envía confirmación', async () => {
    await go('')
    await wait(1500)
    await page.fill('#nl', 'news@ejemplo.com')
    await page.getByRole('button', { name: 'Suscribirme' }).click()
    await wait(1200)
    expect(/te mandamos un email/.test(await page.locator('footer').innerText()), 'sin confirmación')
    return 'ok'
  })
  await t('Fixture se exporta a calendario (.ics)', async () => {
    await go('futbol/fixture')
    await wait(1500)
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), page.getByRole('button', { name: 'Agregar al calendario' }).click()])
    const p = await dl.path()
    const ics = fs.readFileSync(p, 'utf8')
    expect(/BEGIN:VCALENDAR/.test(ics) && (ics.match(/BEGIN:VEVENT/g) || []).length > 0, 'ics vacío')
    return `${(ics.match(/BEGIN:VEVENT/g) || []).length} partidos`
  })

  // 6. accesibilidad (axe) en las páginas principales
  for (const r of ['', 'socios', 'futbol/fixture', 'mi-cuenta', 'club/contacto']) {
    await t(`Accesibilidad (axe) en #/${r}`, async () => {
      await go(r)
      await wait(r === '' ? 3000 : 1500)
      await page.addScriptTag({ content: AXE })
      const res = await E(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'], resultTypes: ['violations'] }))
      const v = res.violations.filter((x) => x.impact === 'serious' || x.impact === 'critical')
      const list = v.map((x) => `${x.id}(${x.nodes.length})`).join(', ')
      expect(!v.length, list)
      return `${res.violations.length} menores`
    })
  }
  // 7. teclado
  await t('Teclado: foco visible al tabular', async () => {
    await go('socios')
    await wait(1000)
    for (let i = 0; i < 4; i++) await page.keyboard.press('Tab')
    const st = await E(() => { const a = document.activeElement; const s = getComputedStyle(a); return { tag: a.tagName, outline: s.outlineStyle + ' ' + s.outlineWidth, shadow: s.boxShadow } })
    expect(st.outline !== 'none 0px' || st.shadow !== 'none', 'sin indicador de foco: ' + JSON.stringify(st))
    return JSON.stringify(st)
  })
  return R
}
