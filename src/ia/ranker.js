// Ranker neuronal de ayudas: rasgos explicables (perfil × programa), red de dos capas
// entrenada con pérdida por pares (RankNet) y Adam, métricas de recuperación y cribado.
import { cos } from './vectores.js'
import { SECTORES, TEMAS } from './texto.js'

export const FEATURES = [
  ['bm25', 'Coincidencia léxica (BM25)'], ['dense', 'Similitud semántica (vectores)'], ['concept', 'Conceptos compartidos'],
  ['sector', 'Sector compatible'], ['benef', 'Tipo de beneficiario'], ['terr', 'Territorio'], ['trl', 'Madurez (TRL)'],
  ['budget', 'Importe del proyecto'], ['consorcio', 'Consorcio disponible'], ['estado', 'Estado de la convocatoria'], ['verif', 'Ficha verificada'], ['spec', 'Especificidad sectorial']
]
const ESTADO = { Abierta: 1, Prevista: 0.85, Permanente: 0.8, Recurrente: 0.75, Desconocido: 0.5, Cerrada: 0.08 }

// Conceptos de un programa: texto + temas y sectores controlados
export function programConcepts(p, textConcepts) {
  const c = new Map(textConcepts)
  for (const t of p.temas || []) { const id = TEMAS[t]?.[1]; if (id) c.set(id, (c.get(id) || 0) + 2) }
  for (const s of p.sectores || []) for (const id of SECTORES[s]?.[1] || []) c.set(id, (c.get(id) || 0) + 1.5)
  return c
}
function wJaccard(a, b) { // a, b: Map concepto→peso
  if (!a.size || !b.size) return 0
  let num = 0, den = 0; const keys = new Set([...a.keys(), ...b.keys()])
  for (const k of keys) { const x = Math.min(1, (a.get(k) || 0) / 2), y = Math.min(1, (b.get(k) || 0) / 2); num += Math.min(x, y); den += Math.max(x, y) }
  return den ? num / den : 0
}

// ---------- Cribado: reglas duras con motivo ----------
export function cribado(profile, p) {
  const out = []
  if (profile.pais && profile.pais !== 'España' && (p.ambito === 'Nacional' || p.ambito === 'Regional')) out.push(`Programa español: la entidad está en ${profile.pais}`)
  else if (p.ambito === 'Regional' && profile.territorio && p.territorio !== profile.territorio) out.push(`Programa de ${p.territorio}; el perfil opera en ${profile.territorio}`)
  else if (p.ambito === 'Regional' && !profile.territorio) out.push(`Programa regional de ${p.territorio}: requiere establecimiento allí`)
  if (profile.tipo && p.beneficiarios?.length && !compatBenef(profile.tipo, p.beneficiarios)) out.push(`Beneficiarios: ${p.beneficiarios.join(', ')}`)
  if (p.consorcio === 'Obligatorio' && !profile.consorcio) out.push('Exige consorcio' + (p.consorcioDetalle ? ': ' + p.consorcioDetalle : ''))
  if (p.estado === 'Cerrada') out.push('Convocatoria cerrada en el corte')
  if (profile.presupuesto && p.importe?.min && profile.presupuesto < p.importe.min) out.push(`Importe mínimo ${Math.round(p.importe.min).toLocaleString('es-ES')} €`)
  if (profile.trl && p.trl && (profile.trl < p.trl[0] - 1 || profile.trl > p.trl[1] + 1)) out.push(`TRL ${p.trl[0]}–${p.trl[1]}`)
  return out
}
function compatBenef(tipo, list) {
  if (list.includes(tipo)) return true
  if (tipo === 'Startup' && list.includes('Pyme')) return true
  if (tipo === 'Pyme' && list.includes('Consorcio')) return true
  if (tipo === 'Consorcio' && (list.includes('Pyme') || list.includes('Gran empresa'))) return true
  return false
}

// ---------- Rasgos ----------
export function features(profile, q, p, ctx) {
  // q: {toks, extra, conceptos, vec}; ctx: {bm25 (Map), bmMax, docVec(p.id), progConcepts(p.id)}
  const f = new Array(FEATURES.length).fill(0)
  f[0] = ctx.bmMax ? (ctx.bm25.get(p.id) || 0) / ctx.bmMax : 0
  f[1] = Math.max(0, cos(q.vec, ctx.docVec(p.id)))
  f[2] = wJaccard(q.conceptos, ctx.progConcepts(p.id))
  const ps = profile.sectores || []
  f[3] = !ps.length ? 0.5 : (p.sectores || []).some(s => ps.includes(s)) ? 1 : (p.sectores || []).includes('transversal') ? 0.6 : 0
  f[4] = !profile.tipo ? 0.6 : compatBenef(profile.tipo, p.beneficiarios || []) ? 1 : 0
  f[5] = p.ambito !== 'Regional' ? 1 : profile.territorio === p.territorio ? 1 : 0
  f[6] = !(profile.trl && p.trl) ? 0.6 : profile.trl >= p.trl[0] && profile.trl <= p.trl[1] ? 1 : Math.min(Math.abs(profile.trl - p.trl[0]), Math.abs(profile.trl - p.trl[1])) <= 1 ? 0.5 : 0
  const im = p.importe || {}
  f[7] = !profile.presupuesto || (im.min == null && im.max == null) ? 0.6 : im.min != null && profile.presupuesto < im.min ? 0 : im.max != null && profile.presupuesto > im.max * 1.5 ? 0.55 : 1
  f[8] = p.consorcio === 'Obligatorio' ? (profile.consorcio ? 1 : 0) : 1
  f[9] = ESTADO[p.estado] ?? 0.5
  f[10] = p.verificado ? 1 : 0.4
  const gs = (p.sectores || []).filter(x => x !== 'transversal')
  f[11] = !gs.length ? 0.6 : !ps.length ? 0.5 : gs.filter(x => ps.includes(x)).length / gs.length
  return f
}

// ---------- Red neuronal (MLP 11 → H → 1) ----------
export class MLP {
  constructor(nIn, nH = 12, seed = 3) {
    let s = seed; const r = () => { s = (s * 16807) % 2147483647; return (s / 2147483647 - 0.5) * 2 }
    this.nIn = nIn; this.nH = nH
    this.W1 = Array.from({ length: nH }, () => Array.from({ length: nIn }, () => r() * Math.sqrt(2 / nIn)))
    this.b1 = new Array(nH).fill(0); this.W2 = Array.from({ length: nH }, () => r() * Math.sqrt(1 / nH)); this.b2 = 0
  }
  forward(x) { const h = this.W1.map((w, j) => Math.tanh(w.reduce((a, wi, i) => a + wi * x[i], this.b1[j]))); return { h, y: h.reduce((a, hj, j) => a + hj * this.W2[j], this.b2) } }
  score(x) { return this.forward(x).y }
  toJSON() { return { nIn: this.nIn, nH: this.nH, W1: this.W1.map(r => r.map(v => +v.toFixed(5))), b1: this.b1.map(v => +v.toFixed(5)), W2: this.W2.map(v => +v.toFixed(5)), b2: +this.b2.toFixed(5) } }
  static from(j) { const m = new MLP(j.nIn, j.nH); Object.assign(m, { W1: j.W1, b1: j.b1, W2: j.W2, b2: j.b2 }); return m }
  // Atribución local: gradiente × entrada respecto a una referencia neutra (0,5)
  explain(x) { const base = x.map(() => 0.5), { h } = this.forward(x); return x.map((xi, i) => { let g = 0; for (let j = 0; j < this.nH; j++) g += this.W2[j] * (1 - h[j] ** 2) * this.W1[j][i]; return g * (xi - base[i]) }) }
}

// Entrenamiento RankNet con Adam. groups: [{X: [[f]], y: [grado]}]
export function trainRankNet(groups, { nH = 16, epochs = 260, lr = 0.02, l2 = 1e-4, seed = 3, onEpoch, manualWeight = 3, maxPairs = 0 } = {}) {
  const nIn = groups[0].X[0].length, m = new MLP(nIn, nH, seed)
  const P = () => [...m.W1.flat(), ...m.b1, ...m.W2, m.b2]
  const set = v => { let k = 0; for (let j = 0; j < nH; j++) for (let i = 0; i < nIn; i++) m.W1[j][i] = v[k++]; for (let j = 0; j < nH; j++) m.b1[j] = v[k++]; for (let j = 0; j < nH; j++) m.W2[j] = v[k++]; m.b2 = v[k++] }
  let theta = P(); const M1 = new Array(theta.length).fill(0), M2 = new Array(theta.length).fill(0); let t = 0
  const pairs = []
  groups.forEach((g, gi) => { for (let i = 0; i < g.y.length; i++) for (let j = 0; j < g.y.length; j++) if (g.y[i] > g.y[j]) pairs.push([gi, i, j, (g.y[i] - g.y[j]) * (g.m && (g.m[i] || g.m[j]) ? manualWeight : 1)]) })
  if (maxPairs && pairs.length > maxPairs) { let s = seed * 7919 + 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = pairs.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[pairs[i], pairs[j]] = [pairs[j], pairs[i]] } pairs.length = maxPairs }
  const curve = []
  for (let ep = 0; ep < epochs; ep++) {
    const grad = new Array(theta.length).fill(0); let loss = 0
    const cache = groups.map(g => g.X.map(x => m.forward(x)))
    const dS = groups.map(g => new Array(g.y.length).fill(0))
    for (const [gi, i, j, w] of pairs) {
      const si = cache[gi][i].y, sj = cache[gi][j].y, d = si - sj, sig = 1 / (1 + Math.exp(d))
      loss += w * Math.log1p(Math.exp(-d)); dS[gi][i] -= w * sig; dS[gi][j] += w * sig
    }
    groups.forEach((g, gi) => g.X.forEach((x, n) => {
      const ds = dS[gi][n]; if (!ds) return
      const { h } = cache[gi][n]; let k = 0
      for (let j = 0; j < nH; j++) { const dh = ds * m.W2[j] * (1 - h[j] ** 2); for (let i = 0; i < nIn; i++) grad[k++] += dh * x[i] }
      for (let j = 0; j < nH; j++) grad[k++] += ds * m.W2[j] * (1 - h[j] ** 2)
      for (let j = 0; j < nH; j++) grad[k++] += ds * h[j]
      grad[k] += ds
    }))
    t++
    const N = Math.max(1, pairs.length)
    for (let k = 0; k < theta.length; k++) {
      const g = grad[k] / N + l2 * theta[k]
      M1[k] = 0.9 * M1[k] + 0.1 * g; M2[k] = 0.999 * M2[k] + 0.001 * g * g
      theta[k] -= lr * (M1[k] / (1 - 0.9 ** t)) / (Math.sqrt(M2[k] / (1 - 0.999 ** t)) + 1e-8)
    }
    set(theta)
    curve.push(loss / N); onEpoch?.(ep, loss / N)
  }
  return { model: m, curve, pairs: pairs.length }
}

// ---------- Métricas ----------
export function ndcg(ranked, rel, k = 10) {
  const dcg = ranked.slice(0, k).reduce((a, id, i) => a + ((2 ** (rel.get(id) || 0)) - 1) / Math.log2(i + 2), 0)
  const ideal = [...rel.values()].sort((a, b) => b - a).slice(0, k).reduce((a, r, i) => a + ((2 ** r) - 1) / Math.log2(i + 2), 0)
  return ideal ? dcg / ideal : 0
}
export function apAt(ranked, rel, thr = 2) {
  let hit = 0, s = 0; const tot = [...rel.values()].filter(r => r >= thr).length
  ranked.forEach((id, i) => { if ((rel.get(id) || 0) >= thr) { hit++; s += hit / (i + 1) } })
  return tot ? s / tot : 0
}
export function mrr(ranked, rel, thr = 2) { const i = ranked.findIndex(id => (rel.get(id) || 0) >= thr); return i < 0 ? 0 : 1 / (i + 1) }
export function precisionAt(ranked, rel, k = 5, thr = 2) { return ranked.slice(0, k).filter(id => (rel.get(id) || 0) >= thr).length / k }
