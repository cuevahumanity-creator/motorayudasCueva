// Motor unificado: el mismo código construye los rasgos al entrenar (Node) y al buscar (navegador).
import { tokens, conceptos, expand, SECTORES, TEMAS } from './texto.js'
import { BM25, Embedder, cos } from './vectores.js'
import { features, cribado, programConcepts, MLP } from './ranker.js'
import { scorePartner, rolesOf, DEFAULT_W } from './partners.js'

export const progText = p => [p.nombre, p.organismo, p.descripcion, (p.requisitos || []).join('. '), (p.temas || []).map(t => TEMAS[t]?.[0] || t).join(', '), (p.sectores || []).map(s => SECTORES[s]?.[0] || s).join(', '), p.instrumento, p.encajeCueva].filter(Boolean).join('. ')
export const partnerText = p => [p.nombre, p.tipo, p.texto, (p.capacidades || []).join(', '), p.municipio, p.territorio].filter(Boolean).join('. ')
export const profileText = pr => [pr.texto, pr.nombre, (pr.temas || []).map(t => TEMAS[t]?.[0] || t).join(', '), (pr.sectores || []).map(s => SECTORES[s]?.[0] || s).join(', ')].filter(Boolean).join('. ')

export class Motor {
  constructor({ programas, partners = [], capas = [], modelo }) {
    this.programas = programas; this.partners = partners; this.capas = capas
    this.emb = new Embedder(modelo.emb)
    this.mlp = modelo.ranker ? MLP.from(modelo.ranker) : null
    // Programas
    this.pToks = new Map(programas.map(p => [p.id, tokens(progText(p))]))
    this.pBM = new BM25(programas.map(p => ({ id: p.id, toks: this.pToks.get(p.id) })))
    this.pVec = new Map(); this.pCon = new Map()
    for (const p of programas) { const t = this.pToks.get(p.id); this.pVec.set(p.id, this.emb.doc(t)); this.pCon.set(p.id, programConcepts(p, conceptos('', t))) }
    // Partners (perezoso para el navegador)
    this._partnersReady = false
    this.capaVec = capas.map(c => this.emb.doc(tokens(c.texto)))
  }
  query(textOrProfile) {
    const text = typeof textOrProfile === 'string' ? textOrProfile : profileText(textOrProfile)
    const ex = expand(text)
    const vec = this.emb.doc([...ex.tokens, ...ex.extra.slice(0, 40)])
    return { text, toks: ex.tokens, extra: ex.extra, conceptos: ex.conceptos, vec }
  }
  featurize(profile, q = this.query(profile)) {
    const bm = this.pBM.score(q.toks, q.extra), bmMax = Math.max(0, ...bm.values())
    const ctx = { bm25: bm, bmMax, docVec: id => this.pVec.get(id), progConcepts: id => this.pCon.get(id) }
    return this.programas.map(p => ({ p, f: features(profile, q, p, ctx) }))
  }
  // Búsqueda de ayudas: puntuación neuronal + cribado + explicación
  ayudas(profile, { model = 'mlp' } = {}) {
    const q = this.query(profile), rows = this.featurize(profile, q)
    for (const r of rows) {
      r.score = model === 'bm25' ? r.f[0] : model === 'dense' ? r.f[1] : this.mlp ? this.mlp.score(r.f) : r.f.reduce((a, b) => a + b, 0)
      r.explain = this.mlp ? this.mlp.explain(r.f) : null
      r.cribado = cribado(profile, r.p)
    }
    // calibración a 0–100 por posición relativa
    const s = rows.map(r => r.score), mn = Math.min(...s), mx = Math.max(...s)
    for (const r of rows) r.pct = mx > mn ? Math.round((r.score - mn) / (mx - mn) * 100) : 50
    rows.sort((a, b) => (a.cribado.length > 0) - (b.cribado.length > 0) || b.score - a.score)
    return { q, rows }
  }
  // Partners
  preparePartners() {
    if (this._partnersReady) return
    this.ptVec = new Map(); this.ptLay = new Map()
    for (const p of this.partners) {
      const v = this.emb.doc(tokens(partnerText(p))); this.ptVec.set(p.id, v)
      this.ptLay.set(p.id, this.capaVec.map(c => Math.max(0, cos(v, c))))
    }
    // reescalado por capa entre los percentiles 5 y 95 del universo de entidades
    const L = this.capaVec.length, vals = [...this.ptLay.values()]
    const q = (a, f) => a[Math.min(a.length - 1, Math.floor(a.length * f))]
    const lo = [], hi = []; for (let i = 0; i < L; i++) { const col = vals.map(v => v[i]).sort((a, b) => a - b); lo.push(q(col, 0.05)); hi.push(q(col, 0.95)) }
    for (const [k, v] of this.ptLay) this.ptLay.set(k, v.map((x, i) => Math.max(0, Math.min(1, (x - lo[i]) / ((hi[i] - lo[i]) || 1)))))
    this.ptCentral = new Map(this.partners.map(p => [p.id, p.central ?? 0.2]))
    this.ptBM = new BM25(this.partners.map(p => ({ id: p.id, toks: tokens(partnerText(p)) })))
    this._partnersReady = true
  }
  partnersFor(obj, w = DEFAULT_W) { // obj: {texto|profile, capas, roles, territorio}
    this.preparePartners()
    const q = this.query(obj.profile || obj.texto || '')
    const bm = this.ptBM.score(q.toks, q.extra), bmMax = Math.max(1e-9, ...bm.values())
    const ctx = { vec: id => this.ptVec.get(id), layerFit: id => this.ptLay.get(id), central: id => this.ptCentral.get(id) ?? 0.2 }
    const o = { vec: q.vec, capas: obj.capas, roles: obj.roles, territorio: obj.territorio }
    return this.partners.map(p => { const r = scorePartner(p, o, ctx, w); const lex = (bm.get(p.id) || 0) / bmMax; return { p, ...r, lex, s: r.s * 0.85 + lex * 0.15, roles: r.roles || rolesOf(p) } }).sort((a, b) => b.s - a.s)
  }
  // Palanca de ayudas de un partner como solicitante (programas compatibles por reglas y tema)
  leverage(p, top = 8) {
    const MAP = { 'Centro tecnológico': 'Centro tecnológico', 'Centro de ensayo': 'Centro tecnológico', Universidad: 'Universidad', 'Organismo público': 'Administración pública', 'Puerto/autoridad': 'Administración pública', 'Clúster': 'Asociación/clúster', 'Clúster/asociación': 'Asociación/clúster', Fabricante: 'Pyme', Integrador: 'Pyme', Constructora: 'Pyme', Proveedor: 'Pyme', 'Socio actual': 'Pyme', 'Registro RII': 'Pyme', 'Directorio ANDECE': 'Pyme' }
    const tipo = MAP[p.tipo]; if (!tipo) return []
    const profile = { texto: partnerText(p), tipo, territorio: p.territorio, pais: p.pais || 'España', consorcio: true }
    return this.ayudas(profile).rows.filter(r => !r.cribado.length).slice(0, top)
  }
}
export { rolesOf }
