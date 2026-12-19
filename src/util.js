// Utilidades comunes: formato, DOM, números aleatorios reproducibles, estadística y geodesia.
export const D = window.PERTE
export const $ = (s, r = document) => r.querySelector(s)
export const $$ = (s, r = document) => [...r.querySelectorAll(s)]
export const esc = x => String(x ?? '').replace(/[<>"&']/g, c => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&amp;' }[c]))
export const norm = x => String(x ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
export const num = (x, p = 0) => x == null || !isFinite(x) ? '—' : Number(x).toLocaleString('es-ES', { useGrouping: 'always', minimumFractionDigits: p, maximumFractionDigits: p })
export const num2 = (x, p = 2) => x == null || !isFinite(x) ? '—' : Number(x).toLocaleString('es-ES', { useGrouping: 'always', maximumFractionDigits: p })
export const eur = (x, p = 0) => x == null || !isFinite(x) ? '—' : num(x, p) + ' €'
export const keur = x => x == null || !isFinite(x) ? '—' : Math.abs(x) >= 1e6 ? num2(x / 1e6, 2) + ' M€' : Math.abs(x) >= 1e3 ? num2(x / 1e3, 1) + ' k€' : num(x) + ' €'
export const pct = (x, p = 1) => x == null || !isFinite(x) ? '—' : num(x * 100, p) + ' %'
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth5 = t => t * t * t * (t * (t * 6 - 15) + 10) // perfil quíntico (velocidad y aceleración nulas en extremos)
export const sum = a => a.reduce((s, x) => s + x, 0)
export const mean = a => a.length ? sum(a) / a.length : NaN
export const sd = a => { if (a.length < 2) return 0; const m = mean(a); return Math.sqrt(sum(a.map(x => (x - m) ** 2)) / (a.length - 1)) }
export const quantile = (a, q) => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y), i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo) }
export const tStudent95 = n => n <= 1 ? NaN : n > 30 ? 1.96 : [12.71, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262, 2.228, 2.201, 2.179, 2.16, 2.145, 2.131, 2.12, 2.11, 2.101, 2.093, 2.086, 2.08, 2.074, 2.069, 2.064, 2.06, 2.056, 2.052, 2.048, 2.045, 2.042][n - 2]

// Generador reproducible (mulberry32) y distribuciones
export function rng(seed = 1) {
  let a = seed >>> 0
  const r = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
  r.tri = (lo, mo, hi) => { const u = r(), c = (mo - lo) / (hi - lo || 1); return u < c ? lo + Math.sqrt(u * (hi - lo) * (mo - lo)) : hi - Math.sqrt((1 - u) * (hi - lo) * (hi - mo)) }
  r.exp = m => -m * Math.log(1 - r())
  r.norm = (m = 0, s = 1) => { const u = 1 - r(), v = r(); return m + s * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }
  r.pick = arr => arr[Math.floor(r() * arr.length)]
  return r
}
export const hashStr = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 }

// Geodesia
const R_EARTH = 6371.0088
export function haversine(a, b) { // [lat, lon] en grados -> km
  const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2
  return 2 * R_EARTH * Math.asin(Math.sqrt(h))
}

// Parseo de trazados SVG del corte (solo M, coordenadas y Z)
export function parseRings(d) {
  const rings = []
  for (const part of d.split(/M/).filter(Boolean)) {
    const nums = part.replace(/Z/gi, ' ').trim().split(/[\s,]+/).map(Number).filter(n => !isNaN(n))
    const ring = []
    for (let i = 0; i + 1 < nums.length; i += 2) ring.push([nums[i], nums[i + 1]])
    if (ring.length > 2) rings.push(ring)
  }
  return rings
}
export function pointInRing(p, ring) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j]
    if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) inside = !inside
  }
  return inside
}
export function ringArea(r) { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(a / 2) }
export function bbox(rings) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const r of rings) for (const [x, y] of r) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y) } return [x0, y0, x1, y1] }

// Ajuste afín por mínimos cuadrados: (lat, lon) -> (x, y) del plano del corte
function solve3(A, b) { // Gauss 3x3
  const m = A.map((r, i) => [...r, b[i]])
  for (let c = 0; c < 3; c++) { let p = c; for (let r = c + 1; r < 3; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;[m[c], m[p]] = [m[p], m[c]]; for (let r = 0; r < 3; r++) if (r !== c) { const f = m[r][c] / m[c][c]; for (let k = c; k < 4; k++) m[r][k] -= f * m[c][k] } }
  return [m[0][3] / m[0][0], m[1][3] / m[1][1], m[2][3] / m[2][2]]
}
export function fitAffine(pairs) { // pairs: [[lat,lon],[x,y]]
  const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], bx = [0, 0, 0], by = [0, 0, 0]
  for (const [[la, lo], [x, y]] of pairs) { const v = [lo, la, 1]; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) A[i][j] += v[i] * v[j]; bx[i] += v[i] * x; by[i] += v[i] * y } }
  const cx = solve3(A, bx), cy = solve3(A, by)
  return ([la, lo]) => [cx[0] * lo + cx[1] * la + cx[2], cy[0] * lo + cy[1] * la + cy[2]]
}
let _proj
export function project(ll) { // usa un ajuste peninsular y otro para Canarias (representada desplazada en el corte)
  if (!_proj) {
    const pen = [], can = []
    for (const p of Object.values(D.P)) { if (['51', '52'].includes(p.id)) continue; (['35', '38'].includes(p.id) ? can : pen).push([[p.lat, p.lon], [p.x, p.y]]) }
    const fp = fitAffine(pen)
    // Canarias: dos puntos; escala de la península con traslación propia
    const c0 = can[0], c1 = can[1], sx = (c1[1][0] - c0[1][0]) / (c1[0][1] - c0[0][1]), sy = (c1[1][1] - c0[1][1]) / (c1[0][0] - c0[0][0])
    _proj = { fp, can: ll => [c0[1][0] + (ll[1] - c0[0][1]) * sx, c0[1][1] + (ll[0] - c0[0][0]) * sy] }
  }
  return ll[0] < 30 ? _proj.can(ll) : _proj.fp(ll)
}

// DOM
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v)
    else if (k === 'html') el.innerHTML = v
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v)
    else el.setAttribute(k, v === true ? '' : v)
  }
  for (const k of kids.flat()) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(k))
  return el
}
export function download(name, text, type = 'text/plain;charset=utf-8') {
  const a = h('a', { href: URL.createObjectURL(new Blob([text], { type })), download: name })
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 500)
}
export function csv(rows, cols) {
  const cell = v => { if (v == null) return ''; if (typeof v === 'number') return String(v).replace('.', ','); const s = String(v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s }
  return '﻿' + [cols.map(c => c[0]).join(';'), ...rows.map(r => cols.map(c => cell(typeof c[1] === 'function' ? c[1](r) : r[c[1]])).join(';'))].join('\r\n')
}
export const localHref = archivo => archivo ? '../' + archivo.split('#')[0].split('/').map(encodeURIComponent).join('/') + (archivo.includes('#') ? '#' + archivo.split('#')[1] : '') : null

// Pequeño almacén reactivo compartido entre salas
const subs = new Set()
export const store = {
  state: {
    ficha: null,           // id de ficha seleccionada
    destino: 'menorca-ciutadella',
    modulo: { L: 12, W: 3.4, H: 3.2, sistema: 'madera', paso: 0.6, plantas: 4, porPlanta: 6, bano: true, ventanas: 2 },
    linea: 'volumetrico'
  },
  set(patch) { Object.assign(this.state, patch); subs.forEach(f => f(this.state, patch)) },
  on(f) { subs.add(f); return () => subs.delete(f) }
}
export const debounce = (f, ms = 120) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms) } }
export const fichaById = new Map(D.fichas.map(f => [f.id, f]))
export const ROLE_COLORS = { Fabricante: '#19d3b5', Constructora: '#ff8a3d', Integrador: '#ffb35c', Proveedor: '#8aa0ab', Promotor: '#c38bff', Prescriptor: '#4aa8ff', 'Centro de ensayo': '#5ce1ff', Impulsor: '#7fe07a', 'Clúster': '#e6d45a' }
export const CRIT = ['Encaje CUEVA', 'Capacidad', 'Caso', 'Acceso, plazo y logística', 'Complementariedad'], CRIT_MAX = [30, 25, 20, 15, 10]

// Colores del tema actual para lienzos (canvas) y escenas 3D
let _tc, _tcKey
export function themeColors() {
  const key = document.documentElement.dataset.theme || 'dark'
  if (_tc && _tcKey === key) return _tc
  const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim()
  _tcKey = key
  _tc = { light: key === 'light', txt: v('--txt'), mut: v('--mut'), bg: v('--bg'), edge: v('--edge'), dim: v('--edge-dim'), on: v('--edge-on'), bg3d: key === 'light' ? 0xe9eff4 : 0x05070a, sea: key === 'light' ? 0xd5e0e8 : 0x08131b }
  return _tc
}
export const isLight = () => document.documentElement.dataset.theme === 'light'
