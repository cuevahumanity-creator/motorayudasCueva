// Motor de alianzas: encaje vectorial con las capas de CUEVA OS, roles, territorio,
// evidencia, relación existente, centralidad y palanca de ayudas; constructor de consorcios.
import { cos } from './vectores.js'

export const ROLES = {
  'Solicitante industrial': 'Pyme o empresa que solicita la ayuda y ejecuta la inversión; CUEVA aporta tecnología.',
  'Cliente piloto': 'Entidad donde se despliega y mide el piloto.',
  'Centro de I+D': 'Centro tecnológico o universidad que aporta investigación y validación.',
  'Validación y ensayo': 'Organismo que ensaya, certifica o evalúa el producto.',
  'Socio industrial': 'Fabricante o integrador que coproduce o distribuye.',
  'Acceso a mercado': 'Clúster, asociación o plataforma que abre canal y difusión.',
  'Compra pública': 'Administración o autoridad que puede contratar o licitar.',
  'Estándar e interoperabilidad': 'Entidad de estándares (identificación, BIM, datos).',
  'Socio internacional': 'Entidad fuera de España para consorcios transnacionales.'
}
const ROLE_BY_TYPE = {
  Fabricante: ['Solicitante industrial', 'Cliente piloto', 'Socio industrial'], Integrador: ['Socio industrial', 'Cliente piloto'], Constructora: ['Cliente piloto', 'Socio industrial'],
  Promotor: ['Cliente piloto', 'Compra pública'], Proveedor: ['Socio industrial'], Prescriptor: ['Acceso a mercado'], 'Centro de ensayo': ['Validación y ensayo', 'Centro de I+D'],
  Impulsor: ['Acceso a mercado', 'Centro de I+D'], 'Clúster': ['Acceso a mercado'], 'Centro tecnológico': ['Centro de I+D', 'Validación y ensayo'], Universidad: ['Centro de I+D'],
  'Organismo público': ['Compra pública', 'Cliente piloto'], 'Clúster/asociación': ['Acceso a mercado'], Plataforma: ['Acceso a mercado', 'Estándar e interoperabilidad'],
  'Puerto/autoridad': ['Cliente piloto', 'Compra pública'], 'Estándar': ['Estándar e interoperabilidad'], 'Socio actual': ['Socio industrial', 'Cliente piloto'], Oportunidad: ['Cliente piloto'],
  Empresa: ['Socio industrial', 'Cliente piloto'], 'Registro RII': ['Solicitante industrial', 'Socio industrial'], 'Directorio ANDECE': ['Solicitante industrial', 'Socio industrial']
}
export const rolesOf = p => {
  const r = new Set(ROLE_BY_TYPE[p.tipo] || ['Socio industrial'])
  if (p.pais && p.pais !== 'España') r.add('Socio internacional')
  return [...r]
}
export const DEFAULT_W = { sem: 30, capa: 20, rol: 15, terr: 10, evid: 10, rel: 10, red: 5 }

// p: partner normalizado; obj: {vec, capas:[índices], roles:[...], territorio, sectores}
export function scorePartner(p, obj, ctx, w = DEFAULT_W) {
  if (p.pausa) return { s: 0, parts: { sem: 0, capa: 0, rol: 0, terr: 0, evid: 0, rel: 0, red: 0 }, knock: p.pausa }
  const pv = ctx.vec(p.id)
  const sem = Math.max(0, cos(pv, obj.vec))
  const lay = ctx.layerFit(p.id)
  const capa = obj.capas?.length ? obj.capas.reduce((a, i) => a + lay[i], 0) / obj.capas.length : Math.max(...lay)
  const roles = rolesOf(p), need = obj.roles || []
  const rol = !need.length ? 0.5 : need.some(r => roles.includes(r)) ? 1 : 0
  const terr = !obj.territorio ? 0.5 : p.territorio === obj.territorio ? 1 : p.pais && p.pais !== 'España' ? 0.4 : 0.25
  const evid = (p.evid ?? 1) / 3
  const rel = p.relacion ? Math.min(1, 0.4 + p.relacion / 5 * 0.6) : 0
  const red = ctx.central(p.id)
  const parts = { sem, capa, rol, terr, evid, rel, red }
  const tot = Object.values(w).reduce((a, b) => a + b, 0) || 1
  const s = Object.entries(w).reduce((a, [k, v]) => a + v * parts[k], 0) / tot
  return { s, parts, roles }
}

// Constructor de consorcio: cubre roles con un socio distinto por plaza maximizando la puntuación,
// con diversidad territorial opcional. Voraz + mejora local por intercambio (2-opt sobre plazas).
export function buildConsortium(candidates, slots, { maxPerTerritorio = 2, minPaises = 1 } = {}) {
  // candidates: [{p, s, roles}], slots: ['Cliente piloto', ...]
  const pick = new Array(slots.length).fill(null)
  const used = new Set(), terrCount = new Map(), tk = c => c.p.territorio || (c.p.pais && c.p.pais !== 'España' ? c.p.pais : null)
  const inc = (c, d) => { const k = tk(c); if (k) terrCount.set(k, (terrCount.get(k) || 0) + d) }
  const okFor = (c, slot) => c.roles.includes(slot) && !used.has(c.p.id) && (!tk(c) || (terrCount.get(tk(c)) || 0) < maxPerTerritorio)
  const order = slots.map((s, i) => [i, candidates.filter(c => c.roles.includes(s)).length]).sort((a, b) => a[1] - b[1]) // plazas más escasas primero
  for (const [i] of order) {
    const best = candidates.filter(c => okFor(c, slots[i])).sort((a, b) => b.s - a.s)[0]
    if (best) { pick[i] = best; used.add(best.p.id); inc(best, 1) }
  }
  // mejora local: sustituir cada plaza por un candidato libre mejor
  let improved = true, it = 0
  while (improved && it++ < 50) {
    improved = false
    for (let i = 0; i < slots.length; i++) {
      const cur = pick[i]; if (cur) { used.delete(cur.p.id); inc(cur, -1) }
      const best = candidates.filter(c => okFor(c, slots[i])).sort((a, b) => b.s - a.s)[0]
      if (best && (!cur || best.s > cur.s + 1e-9)) { pick[i] = best; improved = improved || best !== cur }
      const now = pick[i]; if (now) { used.add(now.p.id); inc(now, 1) }
    }
  }
  const paises = new Set(pick.filter(Boolean).map(c => c.p.pais || 'España'))
  const total = slots.length ? pick.reduce((a, c) => a + (c?.s || 0), 0) / slots.length : 0
  return { pick, total, faltan: slots.filter((s, i) => !pick[i]), paises: [...paises], cumplePaises: paises.size >= minPaises }
}

// k-medias (k++), determinista, sobre vectores normalizados
export function kmeans(X, k, { iters = 40, seed = 5 } = {}) {
  let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647
  const C = [X[Math.floor(r() * X.length)]]
  while (C.length < k) { const d = X.map(x => Math.min(...C.map(c => 1 - cos(x, c)))), tot = d.reduce((a, b) => a + b, 0); let u = r() * tot, i = 0; while ((u -= d[i]) > 0 && i < X.length - 1) i++; C.push(X[i]) }
  let lab = new Array(X.length).fill(0)
  for (let it = 0; it < iters; it++) {
    lab = X.map(x => { let b = 0, bv = -2; C.forEach((c, j) => { const v = cos(x, c); if (v > bv) { bv = v; b = j } }); return b })
    for (let j = 0; j < k; j++) { const m = X.filter((_, i) => lab[i] === j); if (!m.length) continue; const c = new Float64Array(X[0].length); for (const x of m) for (let q = 0; q < c.length; q++) c[q] += x[q]; C[j] = c }
  }
  return { lab, C }
}
