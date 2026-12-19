// Recuperación léxica (BM25), incrustaciones de palabra entrenadas (PPMI + SVD aleatorizada),
// vectores de documento SIF y utilidades de álgebra. Sin dependencias.
import { tokens } from './texto.js'

// ---------- BM25 ----------
export class BM25 {
  constructor(docs, { k1 = 1.4, b = 0.72 } = {}) { // docs: [{id, toks}]
    this.k1 = k1; this.b = b; this.N = docs.length; this.df = new Map(); this.docs = []
    let tot = 0
    for (const d of docs) {
      const tf = new Map(); for (const t of d.toks) tf.set(t, (tf.get(t) || 0) + 1)
      for (const t of tf.keys()) this.df.set(t, (this.df.get(t) || 0) + 1)
      this.docs.push({ id: d.id, tf, len: d.toks.length }); tot += d.toks.length
    }
    this.avg = tot / Math.max(1, this.N)
  }
  idf(t) { const n = this.df.get(t) || 0; return Math.log(1 + (this.N - n + 0.5) / (n + 0.5)) }
  score(q, extra = [], wExtra = 0.35) { // q: tokens; extra: tokens de expansión con peso reducido
    const terms = new Map(); for (const t of q) terms.set(t, (terms.get(t) || 0) + 1); for (const t of extra) if (!terms.has(t)) terms.set(t, wExtra)
    const out = new Map()
    for (const d of this.docs) {
      let s = 0
      for (const [t, w] of terms) { const f = d.tf.get(t); if (!f) continue; s += w * this.idf(t) * f * (this.k1 + 1) / (f + this.k1 * (1 - this.b + this.b * d.len / this.avg)) }
      if (s > 0) out.set(d.id, s)
    }
    return out
  }
}

// ---------- Álgebra ----------
export const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s }
export const nrm = a => Math.sqrt(dot(a, a))
export const cos = (a, b) => { const d = nrm(a) * nrm(b); return d ? dot(a, b) / d : 0 }
export function normalize(a) { const n = nrm(a) || 1; for (let i = 0; i < a.length; i++) a[i] /= n; return a }
function gramSchmidt(cols, n) { // cols: array de Float64Array(n), ortonormaliza in situ
  for (let j = 0; j < cols.length; j++) {
    for (let i = 0; i < j; i++) { const d = dot(cols[i], cols[j]); for (let r = 0; r < n; r++) cols[j][r] -= d * cols[i][r] }
    const l = nrm(cols[j]) || 1e-12; for (let r = 0; r < n; r++) cols[j][r] /= l
  }
}
export function jacobiEig(A, n, sweeps = 60) { // simétrica n×n (array plano), devuelve {vals, vecs (columnas)}
  const a = Float64Array.from(A), v = new Float64Array(n * n); for (let i = 0; i < n; i++) v[i * n + i] = 1
  for (let s = 0; s < sweeps; s++) {
    let off = 0; for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += a[p * n + q] ** 2
    if (off < 1e-20) break
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      const apq = a[p * n + q]; if (Math.abs(apq) < 1e-14) continue
      const th = (a[q * n + q] - a[p * n + p]) / (2 * apq), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), sn = t * c
      for (let k = 0; k < n; k++) { const akp = a[k * n + p], akq = a[k * n + q]; a[k * n + p] = c * akp - sn * akq; a[k * n + q] = sn * akp + c * akq }
      for (let k = 0; k < n; k++) { const apk = a[p * n + k], aqk = a[q * n + k]; a[p * n + k] = c * apk - sn * aqk; a[q * n + k] = sn * apk + c * aqk }
      for (let k = 0; k < n; k++) { const vkp = v[k * n + p], vkq = v[k * n + q]; v[k * n + p] = c * vkp - sn * vkq; v[k * n + q] = sn * vkp + c * vkq }
    }
  }
  const vals = Array.from({ length: n }, (_, i) => a[i * n + i])
  return { vals, vecs: v }
}

// ---------- Entrenamiento de incrustaciones (Node, en compilación) ----------
// corpus: array de arrays de tokens. Devuelve vocabulario, probabilidades y vectores (k dims).
export function trainEmbeddings(corpus, { minCount = 3, maxVocab = 6000, window = 4, k = 72, alpha = 0.75, power = 3, seed = 13, log = () => { } } = {}) {
  const cnt = new Map(); let total = 0
  for (const doc of corpus) for (const t of doc) { cnt.set(t, (cnt.get(t) || 0) + 1); total++ }
  const vocab = [...cnt.entries()].filter(([, c]) => c >= minCount).sort((a, b) => b[1] - a[1]).slice(0, maxVocab).map(x => x[0])
  const V = vocab.length, idx = new Map(vocab.map((w, i) => [w, i]))
  log(`vocabulario ${V} lemas (de ${cnt.size}), ${total} tokens`)
  // coocurrencias ponderadas por distancia
  const co = new Map(), rowSum = new Float64Array(V)
  for (const doc of corpus) {
    const ids = doc.map(t => idx.get(t) ?? -1)
    for (let i = 0; i < ids.length; i++) {
      const a = ids[i]; if (a < 0) continue
      for (let d = 1; d <= window && i + d < ids.length; d++) {
        const b = ids[i + d]; if (b < 0 || b === a) continue
        const w = 1 / d, k1 = a * V + b, k2 = b * V + a
        co.set(k1, (co.get(k1) || 0) + w); co.set(k2, (co.get(k2) || 0) + w); rowSum[a] += w; rowSum[b] += w
      }
    }
  }
  let sumAll = 0; for (const v of rowSum) sumAll += v
  const ctxP = new Float64Array(V); let ctxNorm = 0; for (let j = 0; j < V; j++) { ctxP[j] = rowSum[j] ** alpha; ctxNorm += ctxP[j] }
  // PPMI disperso
  const rows = new Int32Array(co.size), cols = new Int32Array(co.size), vals = new Float64Array(co.size); let nnz = 0
  for (const [key, c] of co) {
    const i = Math.floor(key / V), j = key % V
    const pmi = Math.log((c / sumAll) / ((rowSum[i] / sumAll) * (ctxP[j] / ctxNorm)))
    if (pmi > 0) { rows[nnz] = i; cols[nnz] = j; vals[nnz] = pmi; nnz++ }
  }
  log(`PPMI: ${nnz} entradas positivas`)
  const mul = (X, kk) => { // Y = M·X (X: array de kk columnas Float64Array(V))
    const Y = Array.from({ length: kk }, () => new Float64Array(V))
    for (let e = 0; e < nnz; e++) { const i = rows[e], j = cols[e], v = vals[e]; for (let c = 0; c < kk; c++) Y[c][i] += v * X[c][j] }
    return Y
  }
  // SVD aleatorizada (Halko et al.) con iteraciones de potencia
  let s = seed >>> 0; const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) / 4294967296) * 2 - 1 }
  const kk = k + 10
  let Q = Array.from({ length: kk }, () => Float64Array.from({ length: V }, rnd))
  Q = mul(Q, kk); gramSchmidt(Q, V)
  for (let p = 0; p < power; p++) { Q = mul(Q, kk); gramSchmidt(Q, V); log(`iteración de potencia ${p + 1}/${power}`) }
  const B = mul(Q, kk) // columnas = M·q (M simétrica): B^T = Q^T M
  const G = new Float64Array(kk * kk); for (let a = 0; a < kk; a++) for (let b = a; b < kk; b++) { const d = dot(B[a], B[b]); G[a * kk + b] = d; G[b * kk + a] = d }
  const { vals: ev, vecs } = jacobiEig(G, kk)
  const order = ev.map((v, i) => [v, i]).sort((x, y) => y[0] - x[0]).slice(0, k)
  const vectors = Array.from({ length: V }, () => new Float32Array(k))
  order.forEach(([lam, ci], c) => {
    const sig = Math.sqrt(Math.max(lam, 0)), scale = Math.sqrt(sig) // U·Σ^½ ; U = Q·u
    for (let r = 0; r < V; r++) { let x = 0; for (let a = 0; a < kk; a++) x += Q[a][r] * vecs[a * kk + ci]; vectors[r][c] = x * scale }
  })
  for (const v of vectors) normalize(v)
  const prob = vocab.map(w => cnt.get(w) / total)
  return { vocab, prob, vectors, k, spectrum: order.map(o => Math.sqrt(Math.max(o[0], 0))) }
}

// ---------- Cuantización y uso de incrustaciones ----------
export function quantize(vectors, k) { // int8 por vector, escala por fila
  const bytes = new Int8Array(vectors.length * k), scales = []
  vectors.forEach((v, i) => { let m = 0; for (const x of v) m = Math.max(m, Math.abs(x)); const sc = m / 127 || 1; scales.push(+sc.toPrecision(5)); for (let c = 0; c < k; c++) bytes[i * k + c] = Math.round(v[c] / sc) })
  return { b64: (typeof Buffer !== 'undefined' ? Buffer.from(bytes.buffer).toString('base64') : ''), scales }
}
export class Embedder {
  constructor({ vocab, prob, k, b64, scales, pc }) {
    this.k = k; this.idx = new Map(vocab.map((w, i) => [w, i])); this.prob = prob; this.pc = pc
    const raw = typeof atob !== 'undefined' ? Uint8Array.from(atob(b64), c => c.charCodeAt(0)) : new Uint8Array(Buffer.from(b64, 'base64'))
    const i8 = new Int8Array(raw.buffer, raw.byteOffset, raw.byteLength)
    this.vec = new Float32Array(i8.length); for (let i = 0; i < i8.length; i++) this.vec[i] = i8[i] * scales[Math.floor(i / k)]
  }
  word(t) { const i = this.idx.get(t); return i == null ? null : this.vec.subarray(i * this.k, (i + 1) * this.k) }
  // Vector SIF (Arora et al.): media ponderada a/(a+p(w)) menos la proyección en la primera componente
  doc(toks, a = 1e-3) {
    const out = new Float64Array(this.k); let n = 0
    for (const t of toks) { const i = this.idx.get(t); if (i == null) continue; const w = a / (a + this.prob[i]); for (let c = 0; c < this.k; c++) out[c] += w * this.vec[i * this.k + c]; n++ }
    if (!n) return out
    for (let c = 0; c < this.k; c++) out[c] /= n
    if (this.pc) { const d = dot(out, this.pc); for (let c = 0; c < this.k; c++) out[c] -= d * this.pc[c] }
    return normalize(out)
  }
  neighbours(t, n = 8) { const v = this.word(t); if (!v) return []; const res = []; for (const [w, i] of this.idx) { if (w === t) continue; res.push([w, dot(v, this.vec.subarray(i * this.k, (i + 1) * this.k))]) } return res.sort((a, b) => b[1] - a[1]).slice(0, n) }
}
// Primera componente principal de un conjunto de vectores (potencia)
export function firstPC(vs, k) {
  let v = new Float64Array(k).fill(1 / Math.sqrt(k))
  for (let it = 0; it < 50; it++) { const nv = new Float64Array(k); for (const x of vs) { const d = dot(x, v); for (let c = 0; c < k; c++) nv[c] += d * x[c] } v = normalize(nv) }
  return Array.from(v, x => +x.toFixed(6))
}

// ---------- Proyección 2D (t-SNE exacto, para conjuntos de cientos de puntos) ----------
export function tsne(X, { perplexity = 18, iters = 700, seed = 7, lr = 40 } = {}) {
  const n = X.length, D = new Float64Array(n * n)
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const d = 2 - 2 * cos(X[i], X[j]); D[i * n + j] = D[j * n + i] = Math.max(d, 0) }
  const P = new Float64Array(n * n), target = Math.log(perplexity)
  for (let i = 0; i < n; i++) {
    let lo = 1e-8, hi = 1e8, beta = 1
    for (let t = 0; t < 60; t++) {
      let sum = 0, H = 0
      for (let j = 0; j < n; j++) { if (j === i) continue; const p = Math.exp(-D[i * n + j] * beta); P[i * n + j] = p; sum += p }
      for (let j = 0; j < n; j++) { if (j === i) continue; const p = P[i * n + j] / (sum || 1e-12); P[i * n + j] = p; if (p > 1e-12) H -= p * Math.log(p) }
      if (Math.abs(H - target) < 1e-4) break
      if (H > target) { lo = beta; beta = hi > 1e7 ? beta * 2 : (beta + hi) / 2 } else { hi = beta; beta = (beta + lo) / 2 }
    }
  }
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const p = (P[i * n + j] + P[j * n + i]) / (2 * n); P[i * n + j] = P[j * n + i] = Math.max(p, 1e-12) }
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 - 0.5
  const Y = Array.from({ length: n }, () => [rnd() * 1e-2, rnd() * 1e-2]), U = Y.map(() => [0, 0]), G = Y.map(() => [1, 1])
  for (let it = 0; it < iters; it++) {
    const ex = it < 120 ? 4 : 1, mom = it < 250 ? 0.5 : 0.8
    const Q = new Float64Array(n * n); let qs = 0
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dx = Y[i][0] - Y[j][0], dy = Y[i][1] - Y[j][1], q = 1 / (1 + dx * dx + dy * dy); Q[i * n + j] = Q[j * n + i] = q; qs += 2 * q }
    for (let i = 0; i < n; i++) {
      let gx = 0, gy = 0
      for (let j = 0; j < n; j++) { if (i === j) continue; const q = Q[i * n + j], m = 4 * (ex * P[i * n + j] - q / qs) * q; gx += m * (Y[i][0] - Y[j][0]); gy += m * (Y[i][1] - Y[j][1]) }
      for (const [c, g] of [[0, gx], [1, gy]]) { if (!isFinite(g)) continue; G[i][c] = Math.min(10, Math.sign(g) !== Math.sign(U[i][c]) ? G[i][c] + 0.2 : Math.max(0.01, G[i][c] * 0.8)); U[i][c] = Math.max(-2, Math.min(2, mom * U[i][c] - lr * G[i][c] * g)); Y[i][c] += U[i][c] }
    }
  }
  return Y.map(p => [+p[0].toFixed(3), +p[1].toFixed(3)])
}
export { tokens }
