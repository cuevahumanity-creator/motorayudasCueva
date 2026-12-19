// Seguimiento de solicitudes: estado por programa guardado en este navegador (localStorage),
// exportable e importable en JSON. No se envía a ningún servidor.
const KEY = 'cueva-seguimiento-v1'
export const ESTADOS = ['Por estudiar', 'En preparación', 'Presentada', 'Concedida', 'Descartada']
let mem = null
export function load() {
  if (mem) return mem
  try { mem = JSON.parse(localStorage.getItem(KEY) || '{}') } catch { mem = {} }
  if (typeof mem !== 'object' || Array.isArray(mem) || !mem) mem = {}
  return mem
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(mem)) } catch { } window.dispatchEvent(new CustomEvent('cueva-seguimiento')) }
export const get = id => load()[id] || null
export function set(id, patch) {
  load(); const prev = mem[id] || { estado: 'Por estudiar', proyecto: '', nota: '', alta: new Date().toISOString().slice(0, 10) }
  mem[id] = { ...prev, ...patch, cambio: new Date().toISOString().slice(0, 10) }
  if (!ESTADOS.includes(mem[id].estado)) mem[id].estado = 'Por estudiar'
  save()
}
export function remove(id) { load(); delete mem[id]; save() }
export function toggle(id) { get(id) ? remove(id) : set(id, {}) }
export function exportJSON() { return JSON.stringify({ formato: 'cueva-seguimiento/1', exportado: new Date().toISOString(), datos: load() }, null, 2) }
export function importJSON(text, validIds) {
  const j = JSON.parse(text)
  if (j?.formato !== 'cueva-seguimiento/1' || !j.datos || typeof j.datos !== 'object' || Array.isArray(j.datos)) throw new Error('Formato no reconocido')
  let n = 0; load()
  for (const [id, v] of Object.entries(j.datos)) { if (!validIds.has(id) || !v || typeof v !== 'object') continue; mem[id] = { estado: ESTADOS.includes(v.estado) ? v.estado : 'Por estudiar', proyecto: String(v.proyecto || '').slice(0, 80), nota: String(v.nota || '').slice(0, 2000), alta: String(v.alta || '').slice(0, 10), cambio: String(v.cambio || '').slice(0, 10) }; n++ }
  save(); return n
}
