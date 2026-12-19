// Arranque · CUEVA · Motor de ayudas, mercado y alianzas
import { $, h } from './util.js'
import { buildRail, buildClocks, bindGlobalKeys, closeDrawer, toast } from './ui.js'
import { engine } from './engine.js'
import { cuevaMark, faviconHref } from './marca.js'
import { mostrarPortada, accesoConcedido, cerrarSesion } from './portada.js'
import { mountRadar } from './vistas/radar.js'
import { mountBuscador } from './vistas/buscador.js'
import { mountProyectos } from './vistas/proyectos.js'
import { mountPartners } from './vistas/partners.js'
import { mountCapacidades } from './vistas/capacidades.js'
import { mountMercado } from './vistas/mercado.js'
import { mountSeguimiento } from './vistas/seguimiento.js'
import { mountAtlas } from './atlas.js'
import { mountRed } from './vistas/red.js'
import { mountLaboratorio } from './vistas/laboratorio.js'
import { mountAyudas as mountCalculadora, run as runCalc } from './ayudas.js'
import { mountMetodo } from './vistas/metodo.js'

const ROUTES = { radar: mountRadar, ayudas: mountBuscador, proyectos: mountProyectos, partners: mountPartners, seguimiento: mountSeguimiento, capacidades: mountCapacidades, mercado: mountMercado, territorio: mountAtlas, red: mountRed, laboratorio: mountLaboratorio, calculadora: mountCalculadora, metodo: mountMetodo }
let cleanup = null, current = null

function go(force = false) {
  const id = (location.hash.slice(1) || 'radar').split('?')[0]
  if (!ROUTES[id] && current && id) { $('#stage').focus(); return } // anclas internas (p. ej. «Ir al contenido»)
  const route = ROUTES[id] ? id : 'radar'
  if (route === current && !force) return
  try { cleanup?.() } catch (e) { console.warn(e) }
  cleanup = null
  const stage = $('#stage'); stage.innerHTML = ''; current = route; buildRail(route)
  try { cleanup = ROUTES[route](stage) } catch (e) { console.error(e); stage.append(h('div', { class: 'page' }, h('h2', {}, 'No se pudo abrir la sala'), h('p', { class: 'mut' }, String(e.message || e)))) }
  stage.focus({ preventScroll: true })
}

// ---------- Tema ----------
const SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>'
const MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg>'
function getTheme() { try { const t = localStorage.getItem('cueva-tema'); if (t === 'light' || t === 'dark') return t } catch { } return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark' }
function applyTheme(t) {
  document.documentElement.dataset.theme = t
  const b = $('#themeBtn'); if (b) { b.innerHTML = t === 'light' ? MOON : SUN; b.setAttribute('aria-label', t === 'light' ? 'Cambiar a tema oscuro' : 'Cambiar a tema claro') }
}
function toggleTheme(remount) {
  const t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'
  applyTheme(t); try { localStorage.setItem('cueva-tema', t) } catch { }
  if (remount && current) go(true)
}

function boot() {
  buildClocks(); bindGlobalKeys()
  $('#themeBtn').onclick = () => toggleTheme(true)
  $('#lockBtn').onclick = () => cerrarSesion()
  addEventListener('hashchange', () => { closeDrawer(); go() })
  addEventListener('cueva-refresh', () => go(true))
  go()
  window.__cueva = { ok: true, motor: () => engine(), calc: k => runCalc(k), tema: () => document.documentElement.dataset.theme }
}

function start() {
  applyTheme(getTheme())
  $('#favicon')?.setAttribute('href', faviconHref())
  if (!window.CUEVA || !window.CUEVA_MODELO || !window.PERTE) { document.body.innerHTML = '<p style="padding:30px;font-family:sans-serif">Faltan archivos de app/. Conserva junta la carpeta de la aplicación.</p>'; return }
  $('#brandLogo').innerHTML = cuevaMark({ size: 34 })
  const C = window.CUEVA
  if (accesoConcedido()) return boot()
  mostrarPortada({
    stats: [[C.programas.length, 'programas'], [C.partners.filter(p => !['Registro RII', 'Directorio ANDECE'].includes(p.tipo)).length, 'socios evaluados'], [C.capacidades.lista.length, 'capacidades'], [C.proyectos.length, 'proyectos']],
    onOk: boot, onTheme: () => toggleTheme(false)
  })
}
start()
