// Auditoría funcional automática (sin red): portada y código, cálculos de referencia, motores,
// doce salas en tema oscuro y claro, recorrido de estrés de todos los controles, móvil y red.
'use strict'
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'), assert = require('assert/strict')
let pw; try { pw = require('playwright') } catch { pw = require(path.join(process.env.USERPROFILE || '', '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')) }
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'verificacion'), TARGET = pathToFileURL(path.join(ROOT, 'index.html')).href
const BROWSER = [process.env.BROWSER, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => p && fs.existsSync(p))
const ROUTES = ['radar', 'ayudas', 'proyectos', 'partners', 'seguimiento', 'capacidades', 'mercado', 'territorio', 'red', 'laboratorio', 'calculadora', 'metodo']
fs.mkdirSync(OUT, { recursive: true })
;(async () => {
  const profile = path.join(ROOT, 'trabajo', 'perfil-prueba'); fs.rmSync(profile, { recursive: true, force: true }); fs.mkdirSync(profile, { recursive: true })
  const ctx = await pw.chromium.launchPersistentContext(profile, { executablePath: BROWSER, headless: true, offline: true, viewport: { width: 1600, height: 940 }, colorScheme: 'dark', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-first-run', '--disable-background-networking', '--disable-sync', '--disable-extensions'] })
  await ctx.addInitScript(() => { window.print = () => { window.__printed = (window.__printed || 0) + 1 } })
  const p = ctx.pages()[0] || await ctx.newPage(), errors = [], requests = [], ok = [], stress = {}
  p.on('pageerror', e => errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()) })
  p.on('request', r => { if (/^https?:/.test(r.url())) requests.push(r.url()) })
  ctx.on('page', np => { if (np !== p) np.close().catch(() => { }) })
  const shot = n => p.screenshot({ path: path.join(OUT, n + '.png') }), ev = (f, a) => p.evaluate(f, a)
  const go = async (r, wait = 1800) => { await p.evaluate(h => { location.hash = h }, r); await p.waitForTimeout(wait) }
  const typePin = async pin => { const ins = await p.$$('#gate .pin input'); for (let i = 0; i < 6; i++) await ins[i].type(pin[i]) }
  try {
    // 1 · Portada y código
    await p.goto(TARGET); await p.waitForSelector('#gate .pin input'); await p.waitForTimeout(2600); await shot('00-portada-oscura')
    assert.equal(await ev(() => !!window.__cueva), false, 'La app no debe arrancar antes del código')
    await typePin('111111'); await p.waitForTimeout(700)
    assert(await ev(() => document.querySelector('#gate .gmsg').textContent.includes('incorrecto'))); ok.push('Portada: código incorrecto rechazado y la app no arranca')
    await p.click('#gate .gtheme'); await p.waitForTimeout(500); await shot('00-portada-clara'); await p.click('#gate .gtheme')
    await typePin('133113'); await p.waitForFunction(() => window.__cueva?.ok, null, { timeout: 30000 }); await p.waitForTimeout(1500)
    assert.equal(await ev(() => document.getElementById('gate')), null); ok.push('Portada: código 133113 concede acceso (huella SHA-256 con sal)')
    assert.equal(await ev(() => document.documentElement.innerHTML.includes('133113')), false); ok.push('El código no aparece en el documento')
    await shot('01-radar')
    // 2 · Datos y motores
    const D = await ev(() => ({ prog: CUEVA.programas.length, amb: ['UE', 'Internacional', 'Nacional', 'Regional'].map(a => CUEVA.programas.filter(p => p.ambito === a).length), verif: CUEVA.programas.filter(p => p.verificado).length, part: CUEVA.partners.length, proy: CUEVA.proyectos.length, caps: CUEVA.capacidades.lista.length, infra: CUEVA.atlas.nodes.filter(n => n.layer === 'infra').length }))
    assert(D.prog >= 150 && D.amb.every(n => n > 20)); assert.equal(D.proy, 19); assert.equal(D.caps, 218); assert.equal(D.infra, 0)
    ok.push(`Datos: ${D.prog} programas (UE ${D.amb[0]}, int. ${D.amb[1]}, nac. ${D.amb[2]}, reg. ${D.amb[3]}; ${D.verif} verificados), ${D.part} entidades, 19 proyectos, 218 capacidades, sin capa de infraestructura personal`)
    const R = await ev(() => { const M = __cueva.motor(); const top = id => M.ayudas(CUEVA.proyectos.find(p => p.id === id)).rows.filter(r => !r.cribado.length).slice(0, 3).map(r => r.p.id); return { nanca: top('p-nanca-validacion'), menorca: top('p-menorca-islab'), fab: top('p-fabricante-l1'), ports: top('p-smart-ports'), ciudad: top('p-ciudad-mantenimiento'), moolde: M.partnersFor({ profile: CUEVA.proyectos.find(p => p.id === 'p-moolde-circular'), capas: [0, 1, 3, 5], roles: ['Socio industrial', 'Centro de I+D'] }).slice(0, 6).map(x => x.p.nombre) } })
    assert.equal(R.nanca[0], 'es-perte-vivienda-l3'); assert(R.menorca.some(id => id.startsWith('reg-bal-'))); assert(R.fab.includes('es-perte-vivienda-l1')); assert(R.ports.some(id => id.startsWith('es-puertos-40'))); assert.equal(R.ciudad[0], 'es-mciu-fid-cpi'); assert(R.moolde.some(n => /PLASTIC/i.test(n)))
    ok.push('Rankings de referencia: NANCA → PERTE L3, Menorca → Baleares, fabricante → PERTE L1, puertos → Puertos 4.0, ciudad → compra pública innovadora, MOOLDE → PLASTICPeople')
    const robust = await ev(() => { const M = __cueva.motor(), out = []; for (const q of ['', '   ', '<script>alert(1)</script>', 'ñáéíóú ÜÇ', 'x'.repeat(5000), '0', 'RFID'.repeat(200)]) { const r = M.ayudas({ texto: q }).rows; out.push(r.length === CUEVA.programas.length && r.every(x => Number.isFinite(x.score) && Number.isFinite(x.pct))) } return out.every(Boolean) })
    assert(robust); ok.push('Motor robusto ante consultas vacías, largas, con acentos o con código HTML')
    const crib = await ev(() => __cueva.motor().ayudas({ texto: 'digitalizar fábrica', tipo: 'Pyme', territorio: 'Galicia', consorcio: false }).rows.filter(x => x.p.ambito === 'Regional' && x.p.territorio !== 'Galicia').every(x => x.cribado.length > 0))
    assert(crib); ok.push('Cribado territorial con motivo')
    const A = await ev(() => ['IND', 'L3', 'L1', 'L1R'].map(k => { const r = __cueva.calc(k); return [r.raw, r.base, r.ceiling, r.status] }))
    assert.deepEqual(A[0].slice(0, 3), [77680, 75000, 27500]); assert.deepEqual(A[1].slice(0, 3), [54000, 50000, 50000]); assert.deepEqual(A[2].slice(0, 3), [1326000, 543000, 271500]); assert.equal(A[3][3], 'Bloqueado'); ok.push('Calculadora normativa idéntica a A02')
    // 3 · Salas en los dos temas
    for (const theme of ['dark', 'light']) {
      if ((await ev(() => __cueva.tema())) !== theme) { await p.click('#themeBtn'); await p.waitForTimeout(800) }
      for (const [i, r] of ROUTES.entries()) {
        await go(r, r === 'territorio' ? 4000 : 2000)
        assert(!(await ev(() => document.querySelector('#stage').textContent.includes('No se pudo abrir'))), `Sala ${r} (${theme})`)
        await shot(`${theme === 'dark' ? 'a' : 'b'}${String(i + 1).padStart(2, '0')}-${r}`)
      }
    }
    ok.push('Doce salas en tema oscuro y claro sin error')
    if ((await ev(() => __cueva.tema())) !== 'dark') { await p.click('#themeBtn'); await p.waitForTimeout(500) }
    // 4 · Flujos clave
    await go('ayudas', 1500); await p.fill('#bq', 'encofrados de plástico reciclado con pasaporte digital en consorcio europeo'); await p.waitForTimeout(1400)
    assert(await ev(() => document.querySelector('#stage').textContent.includes('Economía circular'))); ok.push('Búsqueda libre: la ontología detecta economía circular')
    await p.locator('[data-cmp]').nth(0).click(); await p.waitForTimeout(400); await p.locator('[data-cmp]').nth(1).click(); await p.waitForTimeout(400); await p.click('#bcmp'); await p.waitForSelector('#drawer.open table.cmp'); await shot('10-comparador'); await p.keyboard.press('Escape'); ok.push('Comparador de programas')
    await p.locator('[data-seg]').first().click(); await p.waitForTimeout(300); await go('seguimiento', 1200)
    assert(await ev(() => document.querySelectorAll('.kcard').length >= 1)); await shot('11-seguimiento'); ok.push('Seguimiento: alta desde el buscador y tablero kanban')
    await go('proyectos', 1500); await p.click('#pdos'); await p.waitForTimeout(400); assert((await ev(() => window.__printed)) >= 1); ok.push('Dossier imprimible de proyecto')
    await go('partners', 1200); await p.click('#ptab button[data-v="consorcio"]'); await p.waitForTimeout(1200); await shot('12-consorcio'); ok.push('Constructor de consorcio')
    await p.keyboard.press('Control+K'); await p.keyboard.type('Horizon'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForSelector('#drawer.open'); await shot('13-ficha-programa'); await p.keyboard.press('Escape'); ok.push('Buscador global abre la ficha')
    await go('laboratorio', 1200); await p.click('#lre'); await p.waitForSelector('text=Reentrenado', { timeout: 180000 }); ok.push('Reentrenamiento en el navegador')
    // 5 · Recorrido de estrés: cada control de cada sala
    for (const r of ROUTES) {
      if (r === 'territorio') continue
      await go(r, 1500); let n = 0
      for (let k = 0; k < 70; k++) {
        const handles = await p.$$('#stage button:not([disabled]):not(#lre), #stage select, #stage input[type=checkbox], #stage [data-open], #stage [data-p], #stage [data-g], #stage [data-s], #stage [data-c], #stage [data-pr], #stage tr[data-id]')
        if (k >= handles.length) break
        const el = handles[k]
        try {
          if (!(await el.isVisible())) continue
          const tag = await el.evaluate(e => e.tagName)
          if (tag === 'SELECT') { const opts = await el.evaluate(e => [...e.options].map(o => o.value)); if (opts.length > 1) await el.selectOption(opts[Math.min(2, opts.length - 1)]) }
          else await el.click({ timeout: 2000 })
          n++; await p.waitForTimeout(120)
          if (await ev(() => document.querySelector('#drawer.open') != null)) await p.keyboard.press('Escape')
          if ((await ev(() => location.hash.slice(1))) !== r) await go(r, 800)
        } catch (e) { /* elementos que desaparecen al re-renderizar */ }
      }
      stress[r] = n
    }
    ok.push('Recorrido de estrés: ' + Object.entries(stress).map(([r, n]) => `${r} ${n}`).join(', ') + ' controles accionados sin errores')
    // 6 · Móvil
    await p.setViewportSize({ width: 390, height: 844 })
    for (const r of ['radar', 'ayudas', 'seguimiento', 'metodo']) { await go(r, 1200); const ov = await ev(() => { const pg = document.querySelector('.page'); return pg ? pg.scrollWidth - pg.clientWidth : 0 }); assert(ov <= 2, `Desbordamiento horizontal en ${r}: ${ov}px`) }
    await shot('14-movil-ayudas'); ok.push('Vista móvil 390 px sin desbordamiento horizontal de página')
    await p.setViewportSize({ width: 1600, height: 940 })
    assert.equal(requests.length, 0, 'Peticiones HTTP: ' + requests.slice(0, 5).join(', ')); ok.push('Cero peticiones de red')
    assert.equal(errors.length, 0, 'Errores: ' + errors.slice(0, 8).join(' | ')); ok.push('Cero errores de página o de consola')
  } catch (e) { errors.push('FALLO: ' + e.message) }
  fs.writeFileSync(path.join(OUT, 'resultado.json'), JSON.stringify({ fecha: new Date().toISOString(), destino: 'index.html (file://)', navegador: path.basename(BROWSER || ''), correcto: ok, estres: stress, errores: errors, peticiones: requests }, null, 2))
  console.log(ok.map(x => '✔ ' + x).join('\n')); if (errors.length) console.log(errors.map(x => '✖ ' + x).join('\n'))
  await ctx.close(); process.exit(errors.length ? 1 : 0)
})()
