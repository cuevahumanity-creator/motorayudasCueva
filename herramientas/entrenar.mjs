// Entrenamiento del motor de búsqueda de ayudas (se ejecuta al compilar, en Node).
import fs from 'node:fs'
import path from 'node:path'
import { tokens, stem, CCAA } from '../src/ia/texto.js'
import { trainEmbeddings, quantize, Embedder, firstPC, tsne } from '../src/ia/vectores.js'
import { trainRankNet, ndcg, apAt, mrr, precisionAt, FEATURES, cribado, MLP } from '../src/ia/ranker.js'
import { Motor, progText, partnerText } from '../src/ia/motor.js'
import { kmeans } from '../src/ia/partners.js'
import { ETIQUETAS } from './etiquetas.mjs'

const log = (...a) => console.log('  ·', ...a)

export { weakGrade, variants } from '../src/ia/etiquetado.js'
import { buildGroups } from '../src/ia/etiquetado.js'

export function entrenar({ programas, partners, capas, proyectos, corpusFiles, extraTexts }) {
  // ---------- 1. Corpus ----------
  const corpus = []
  let chars = 0
  for (const f of corpusFiles) {
    const txt = fs.readFileSync(f, 'utf8'); chars += txt.length
    for (const para of txt.split(/\n\s*\n|(?<=\.)\s+(?=[A-ZÁÉÍÓÚ])/)) { const t = tokens(para); if (t.length > 3) corpus.push(t) }
  }
  for (const t of extraTexts) { const tk = tokens(t); if (tk.length > 2) corpus.push(tk) }
  for (const p of programas) { const tk = tokens(progText(p)); corpus.push(tk, tk) } // doble peso al dominio de ayudas
  log(`corpus: ${corpus.length} fragmentos, ${(chars / 1e6).toFixed(1)} M caracteres de normativa local`)
  const t0 = Date.now()
  const E = trainEmbeddings(corpus, { k: 72, maxVocab: 7000, minCount: 3, window: 4, power: 3, log })
  log(`incrustaciones entrenadas en ${((Date.now() - t0) / 1000).toFixed(1)} s`)
  const q = quantize(E.vectors, E.k)
  const embJSON = { vocab: E.vocab, prob: E.prob.map(x => +x.toPrecision(3)), k: E.k, b64: q.b64, scales: q.scales }
  // componente principal común (SIF) sobre programas y partners
  const tmp = new Embedder({ ...embJSON, pc: null })
  embJSON.pc = firstPC([...programas.map(p => tmp.doc(tokens(progText(p)))), ...partners.slice(0, 400).map(p => tmp.doc(tokens(partnerText(p))))], E.k)
  const modelo = { emb: embJSON, ranker: null }
  const motor = new Motor({ programas, partners, capas, modelo })
  const vecinos = Object.fromEntries(['trazabilidad', 'circular', 'puerto', 'vivienda', 'subvención', 'rfid', 'pasaporte', 'ganadería', 'prefabricado', 'consorcio', 'digitalización', 'startup'].map(w => {
    const key = tokens(w)[0]
    return [w, motor.emb.idx.has(key) ? motor.emb.neighbours(key, 8).map(([x, s]) => [x, +s.toFixed(3)]) : []]
  }))

  // ---------- 2. Perfiles y etiquetas ----------
  const groups = buildGroups(motor, proyectos, ETIQUETAS)
  const nOverrides = Object.values(ETIQUETAS).reduce((a, o) => a + Object.keys(o).length, 0)
  const dist = [0, 1, 2, 3].map(g => groups.reduce((a, G) => a + G.y.filter(v => v === g).length, 0))
  log(`${groups.length} perfiles × ${programas.length} programas; grados 0/1/2/3 = ${dist.join('/')}; ${nOverrides} juicios manuales`)

  // ---------- 3. Validación cruzada por familia de proyecto ----------
  const K = 5, fams = [...new Set(groups.map(g => g.fam))]
  const scorers = {
    'BM25 (léxico)': () => x => x[0],
    'Vectores (semántico)': () => x => x[1],
    'Suma de rasgos': () => x => x.reduce((a, b) => a + b, 0),
    'Red neuronal (RankNet)': train => { const m = trainRankNet(train, { epochs: 220 }).model; return x => m.score(x) }
  }
  const metrics = {}
  for (const [name, make] of Object.entries(scorers)) {
    const acc = { ndcg5: [], ndcg10: [], map: [], mrr: [], p5: [] }
    for (let k = 0; k < K; k++) {
      const testF = new Set(fams.filter((_, i) => i % K === k))
      const train = groups.filter(g => !testF.has(g.fam)), test = groups.filter(g => testF.has(g.fam))
      const sc = make(train)
      for (const g of test) {
        const rel = new Map(g.ids.map((id, i) => [id, g.y[i]]).filter(x => x[1] > 0))
        if (![...rel.values()].some(v => v >= 2)) continue
        const ranked = g.ids.map((id, i) => [id, sc(g.X[i])]).sort((a, b) => b[1] - a[1]).map(x => x[0])
        acc.ndcg5.push(ndcg(ranked, rel, 5)); acc.ndcg10.push(ndcg(ranked, rel, 10)); acc.map.push(apAt(ranked, rel)); acc.mrr.push(mrr(ranked, rel)); acc.p5.push(precisionAt(ranked, rel, 5))
      }
    }
    const m = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)
    metrics[name] = { ndcg5: m(acc.ndcg5), ndcg10: m(acc.ndcg10), map: m(acc.map), mrr: m(acc.mrr), p5: m(acc.p5), n: acc.ndcg10.length }
    log(`${name.padEnd(24)} nDCG@10 ${metrics[name].ndcg10.toFixed(3)} · MAP ${metrics[name].map.toFixed(3)} · MRR ${metrics[name].mrr.toFixed(3)} (${metrics[name].n} perfiles de prueba)`)
  }

  // ---------- 4. Modelo final y relevancia de rasgos ----------
  const fin = trainRankNet(groups, { epochs: 320 })
  modelo.ranker = fin.model.toJSON()
  const evalAll = sc => { let s = 0, n = 0; for (const g of groups) { const rel = new Map(g.ids.map((id, i) => [id, g.y[i]]).filter(x => x[1] > 0)); if (!rel.size) continue; const r = g.ids.map((id, i) => [id, sc(g.X[i])]).sort((a, b) => b[1] - a[1]).map(x => x[0]); s += ndcg(r, rel, 10); n++ } return s / n }
  const base = evalAll(x => fin.model.score(x))
  let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const importancia = FEATURES.map(([k, label], fi) => {
    const pool = groups.flatMap(g => g.X.map(x => x[fi]))
    const drop = evalAll(x => { const c = x.slice(); c[fi] = pool[Math.floor(rnd() * pool.length)]; return fin.model.score(c) })
    return { k, label, delta: +(base - drop).toFixed(4) }
  })
  log(`modelo final: ${fin.pairs} pares, nDCG@10 en entrenamiento ${base.toFixed(3)}`)

  // ---------- 5. Mapa de partners (t-SNE + k-medias) ----------
  motor.preparePartners()
  const mapSet = partners.filter(p => !['Registro RII', 'Directorio ANDECE'].includes(p.tipo))
  const X = mapSet.map(p => motor.ptVec.get(p.id))
  const xy = tsne(X, { perplexity: 16, iters: 650 })
  const K2 = 8, km = kmeans(X, K2)
  const clusters = Array.from({ length: K2 }, (_, j) => {
    const mem = mapSet.filter((_, i) => km.lab[i] === j), cnt = new Map()
    for (const p of mem) for (const t of tokens(partnerText(p))) cnt.set(t, (cnt.get(t) || 0) + 1)
    const df = new Map(); for (const p of mapSet) for (const t of new Set(tokens(partnerText(p)))) df.set(t, (df.get(t) || 0) + 1)
    const top = [...cnt.entries()].filter(([t]) => t.length > 3).map(([t, c]) => [t, c * Math.log(mapSet.length / (df.get(t) || 1))]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0])
    return { id: j, n: mem.length, top }
  })
  const mapa = Object.fromEntries(mapSet.map((p, i) => [p.id, [xy[i][0], xy[i][1], km.lab[i]]]))

  return {
    modelo, mapa, clusters,
    informe: { metricas: metrics, curva: fin.curve.filter((_, i) => i % 4 === 0).map(v => +v.toFixed(5)), importancia, perfiles: groups.length, programas: programas.length, pares: fin.pairs, distribucion: dist, manuales: nOverrides, vecinos, vocab: E.vocab.length, espectro: E.spectrum.slice(0, 24).map(v => +v.toFixed(2)), corpus: { fragmentos: corpus.length, caracteres: chars, archivos: corpusFiles.map(f => path.basename(f)) }, etiquetas: groups.map(g => ({ id: g.id, rel: g.ids.map((id, i) => [id, g.y[i]]).filter(x => x[1] >= 2).sort((a, b) => b[1] - a[1]).slice(0, 12) })) }
  }
}
export { CCAA }
