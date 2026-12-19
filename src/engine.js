// Instancia única del motor en el navegador y utilidades de dominio.
import { Motor } from './ia/motor.js'
import { SECTORES, TEMAS } from './ia/texto.js'
import { esc, num, eur } from './util.js'

export const C = window.CUEVA
export const PROG = new Map(C.programas.map(p => [p.id, p]))
export const PART = new Map(C.partners.map(p => [p.id, p]))
export const PROY = new Map(C.proyectos.map(p => [p.id, p]))
let motor
export function engine() {
  if (!motor) { const t0 = performance.now(); motor = new Motor({ programas: C.programas, partners: C.partners, capas: C.capacidades.capas, modelo: window.CUEVA_MODELO }); motor.loadMs = performance.now() - t0 }
  return motor
}
export const AMBITO_COL = { UE: '#4aa8ff', Internacional: '#b38bff', Nacional: '#19d3b5', Regional: '#ff8a3d' }
export const ESTADO_CLS = { Abierta: 'ok', Prevista: 'acc', Recurrente: 'acc', Permanente: 'acc', Desconocido: 'mut', Cerrada: 'bad' }
export const TIPO_COL = { Fabricante: '#19d3b5', Constructora: '#ff8a3d', Integrador: '#ffb35c', Proveedor: '#8aa0ab', Promotor: '#c38bff', Prescriptor: '#4aa8ff', 'Centro de ensayo': '#5ce1ff', Impulsor: '#7fe07a', 'Clúster': '#e6d45a', 'Socio actual': '#ff5d8a', Oportunidad: '#ffd27a', 'Centro tecnológico': '#5ce1ff', Universidad: '#9fd3ff', 'Organismo público': '#c38bff', 'Clúster/asociación': '#e6d45a', Plataforma: '#7fe07a', 'Puerto/autoridad': '#4aa8ff', 'Estándar': '#ffffff', 'Registro RII': '#3d6f8f', 'Directorio ANDECE': '#6b5a8f' }
export const CAPA_CORTA = ['Identidad', 'Captura', 'Eventos', 'Flujo', 'Prueba POI', 'Pasaporte DPP', 'Reglas e IA', 'Conexión API']
export const sectorName = s => SECTORES[s]?.[0] || s
export const temaName = t => TEMAS[t]?.[0] || t
export const ambitoPill = a => `<span class="pill" style="color:${AMBITO_COL[a]};background:${AMBITO_COL[a]}14">${esc(a)}</span>`
export const estadoPill = e => `<span class="pill ${ESTADO_CLS[e] || 'mut'}">${esc(e)}</span>`
export const finDia = c => new Date(String(c).slice(0, 10) + 'T23:59:59')
export const abiertaAun = p => !!p.fechas?.cierre && finDia(p.fechas.cierre) >= new Date()
export function cierre(p) {
  const c = p.fechas?.cierre; if (!c) return p.fechas?.texto ? esc(String(p.fechas.texto).slice(0, 60)) : '—'
  const fin = finDia(c), d = Math.ceil((fin - new Date()) / 864e5)
  const pas = ['Recurrente', 'Permanente', 'Prevista'].includes(p.estado) ? 'edición anterior' : 'cerrada'
  return `${fin.toLocaleDateString('es-ES')} <span class="${d < 0 ? 'dim' : d < 45 ? 'acc2' : 'mut'}">(${d < 0 ? pas : d === 0 ? 'hoy' : d + ' d'})</span>`
}
export function intensidadTxt(p) {
  const i = p.intensidad || {}, m = p.importe || {}
  const a = i.max != null ? (i.min != null && i.min !== i.max ? `${num(i.min)}–${num(i.max)} %` : `hasta ${num(i.max)} %`) : i.texto ? String(i.texto).slice(0, 70) : ''
  const b = m.max != null ? (m.min != null ? `${eur(m.min)} – ${eur(m.max)}` : `hasta ${eur(m.max)}`) : m.min != null ? `desde ${eur(m.min)}` : ''
  return [a, b].filter(Boolean).join(' · ') || '—'
}
// Perfiles de búsqueda predefinidos: CUEVA, marcas y tipos de socio
export const PERFILES = [
  { id: 'cueva', nombre: 'CUEVA · pyme tecnológica', tipo: 'Pyme', territorio: 'Cataluña', trl: 6, presupuesto: 400000, consorcio: true, sectores: ['tic-software', 'construccion-industrializada'], texto: 'Plataforma ciberfísica CUEVA OS de identidad de activos RFID, captura de eventos, prueba de instalación, pasaporte digital de producto, reglas e IA e integración con BIM, ERP e IoT para procesos industriales y de construcción.' },
  { id: 'startup', nombre: 'CUEVA · empresa emergente', tipo: 'Startup', territorio: 'Cataluña', trl: 6, presupuesto: 800000, consorcio: false, sectores: ['tic-software'], texto: 'Empresa emergente tecnológica que busca capital, préstamo participativo y aceleración para escalar su plataforma de trazabilidad y pasaporte digital.' },
  { id: 'pyme-bal', nombre: 'Socio · pyme industrial en Baleares', tipo: 'Pyme', territorio: 'Illes Balears', trl: 7, presupuesto: 80000, consorcio: false, sectores: ['construccion-industrializada', 'industria-manufactura'], texto: 'Pyme fabricante de prefabricados en Menorca que invierte en maquinaria, moldes, control de línea y digitalización de la producción.' },
  { id: 'pyme-fab', nombre: 'Socio · fabricante pyme en otra comunidad', tipo: 'Pyme', territorio: 'Comunitat Valenciana', trl: 7, presupuesto: 600000, consorcio: false, sectores: ['construccion-industrializada', 'industria-manufactura'], texto: 'Pyme fabricante de módulos y paneles para vivienda industrializada que transforma su proceso con trazabilidad, órdenes desde BIM y control de calidad.' },
  { id: 'centro', nombre: 'Socio · centro tecnológico', tipo: 'Centro tecnológico', territorio: 'País Vasco', trl: 4, presupuesto: 500000, consorcio: true, sectores: ['construccion-industrializada', 'economia-circular'], texto: 'Centro tecnológico que lidera investigación en construcción circular, gemelo digital y pasaporte de materiales en consorcio europeo.' },
  { id: 'ayto', nombre: 'Cliente · ayuntamiento', tipo: 'Administración pública', territorio: 'Illes Balears', trl: 7, presupuesto: 250000, consorcio: false, sectores: ['ciudad-administracion'], texto: 'Ayuntamiento que quiere digitalizar el mantenimiento de la vía pública y el mobiliario urbano con identificación de activos y gemelo digital.' }
]
export function explainHtml(r, FEAT) {
  if (!r.explain) return ''
  const tot = r.explain.reduce((a, b) => a + Math.abs(b), 0) || 1
  return r.explain.map((v, i) => [FEAT[i][1], v, r.f[i]]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 6).map(([l, v, x]) => `<div class="row small" style="gap:8px;margin:3px 0"><span style="width:200px" class="mut">${esc(l)}</span><div style="flex:1;height:8px;position:relative;background:var(--g05);border-radius:4px"><i style="position:absolute;top:0;bottom:0;${v >= 0 ? 'left:50%' : 'right:50%'};width:${Math.abs(v) / tot * 50}%;background:${v >= 0 ? '#19d3b5' : '#ff5d5d'};border-radius:4px"></i><i style="position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:var(--g30)"></i></div><span class="mono tiny" style="width:40px;text-align:right">${x.toFixed(2)}</span></div>`).join('')
}
export { SECTORES, TEMAS }
