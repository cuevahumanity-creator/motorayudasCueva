// Sala Red de interrelaciones: grafo multicapa programas · proyectos · partners · capas · sectores.
import { h, esc, norm, store, themeColors } from '../util.js'
import { C, engine, AMBITO_COL, TIPO_COL, CAPA_CORTA, sectorName } from '../engine.js'
import { openPrograma, openPartner, openProyecto } from '../fichas.js'
import { tip } from '../ui.js'

const TYPE = { proyecto: ['#ffffff', 'Proyecto CUEVA'], programa: ['#4aa8ff', 'Programa'], partner: ['#19d3b5', 'Partner'], capa: ['#ff8a3d', 'Capa CUEVA OS'], sector: ['#ffd27a', 'Sector'] }
function build(M) {
  const nodes = [], idx = new Map(), edges = []
  const add = (id, type, label, data = {}) => { if (idx.has(id)) return idx.get(id); const n = { id, type, label, ...data, deg: 0, x: 0, y: 0, vx: 0, vy: 0, adj: [] }; idx.set(id, n); nodes.push(n); return n }
  const link = (a, b, w) => { edges.push({ a, b, w }); a.deg++; b.deg++; a.adj.push(b); b.adj.push(a) }
  C.capacidades.capas.forEach((c, i) => add('L' + i, 'capa', CAPA_CORTA[i], { i }))
  for (const pr of C.proyectos) {
    const n = add(pr.id, 'proyecto', pr.nombre, { pr })
    for (const i of pr.capas) link(n, idx.get('L' + i), 0.8)
    for (const s of pr.sectores) link(n, add('S:' + s, 'sector', sectorName(s)), 0.5)
    for (const r of M.ayudas(pr).rows.filter(r => !r.cribado.length).slice(0, 6)) link(n, add('G:' + r.p.id, 'programa', r.p.nombre, { p: r.p }), 0.6 + r.pct / 250)
    for (const x of M.partnersFor({ profile: pr, capas: pr.capas, roles: pr.roles, territorio: pr.territorio }).filter(x => !['Registro RII', 'Directorio ANDECE'].includes(x.p.tipo)).slice(0, 5)) link(n, add('P:' + x.p.id, 'partner', x.p.nombre, { pt: x.p }), 0.5 + x.s / 2)
  }
  for (const n of nodes) if (n.type === 'programa') for (const s of n.p.sectores || []) if (idx.has('S:' + s)) link(n, idx.get('S:' + s), 0.25)
  // posiciones iniciales en anillos por tipo
  const ring = { capa: 90, proyecto: 220, sector: 330, programa: 430, partner: 520 }, byT = {}
  for (const n of nodes) (byT[n.type] ||= []).push(n)
  for (const [t, L] of Object.entries(byT)) L.forEach((n, i) => { const a = i / L.length * Math.PI * 2; n.x = Math.cos(a) * ring[t]; n.y = Math.sin(a) * ring[t] })
  // PageRank y comunidades (propagación de etiquetas ponderada, determinista)
  const N = nodes.length; let pr = new Array(N).fill(1 / N); const ix = new Map(nodes.map((n, i) => [n, i]))
  for (let it = 0; it < 40; it++) { const nx = new Array(N).fill(0.15 / N); nodes.forEach((n, i) => { const s = 0.85 * pr[i] / Math.max(1, n.adj.length); for (const m of n.adj) nx[ix.get(m)] += s }); pr = nx }
  const mx = Math.max(...pr); nodes.forEach((n, i) => n.pr = pr[i] / mx)
  const lab = nodes.map((_, i) => i)
  for (let it = 0; it < 12; it++) nodes.forEach((n, i) => { if (n.type === 'capa' || n.type === 'sector') return; const c = new Map(); for (const m of n.adj) { const l = lab[ix.get(m)]; c.set(l, (c.get(l) || 0) + 1 + m.pr) } let b = lab[i], bv = -1; for (const [l, v] of c) if (v > bv || (v === bv && l < b)) { bv = v; b = l } lab[i] = b })
  const comm = new Map(); nodes.forEach((n, i) => { n.comm = lab[i]; comm.set(lab[i], (comm.get(lab[i]) || 0) + 1) })
  return { nodes, edges, idx, ncomm: [...comm.values()].filter(v => v > 2).length }
}
export function mountRed(stage) {
  const root = h('div', { class: 'full grid-bg' }); stage.append(root)
  const cv = h('canvas', { style: { position: 'absolute', inset: 0, width: '100%', height: '100%' } }); root.append(cv)
  const ctx = cv.getContext('2d'), M = engine(), G = build(M), { nodes, edges } = G
  const st = { show: Object.fromEntries(Object.keys(TYPE).map(k => [k, true])), hover: null, sel: null, k: 0.8, ox: 0, oy: 0, alpha: 1, drag: null, q: '', color: 'tipo' }
  const commCol = c => `hsl(${(c * 137.5) % 360},65%,60%)`
  const color = n => st.color === 'comunidad' ? commCol(n.comm) : n.type === 'proyecto' ? (TC.light ? '#1b2951' : '#ffffff') : n.type === 'programa' ? AMBITO_COL[n.p.ambito] : n.type === 'partner' ? (TIPO_COL[n.pt.tipo] || TYPE.partner[0]) : TYPE[n.type][0]
  const radius = n => n.type === 'proyecto' ? 8 : n.type === 'capa' ? 9 : n.type === 'sector' ? 7 : 3 + n.pr * 9
  const left = h('div', { class: 'float left' }), right = h('div', { class: 'float right' }); root.append(left, right)
  const central = nodes.filter(n => n.type === 'programa' || n.type === 'partner').sort((a, b) => b.pr - a.pr).slice(0, 14)
  left.innerHTML = `<div class="phead"><div class="eyebrow">Interrelaciones</div><h2 style="margin:4px 0 8px">Red de oportunidades</h2><input type="search" id="rq" placeholder="Resaltar…" style="width:100%">
    <div class="legend" style="margin-top:10px" id="rt">${Object.entries(TYPE).map(([k, [c, n]]) => `<span style="cursor:pointer" data-t="${k}"><i class="dot" style="background:${c}"></i>${n}</span>`).join('')}</div>
    <div class="seg" id="rc" style="margin-top:10px"><button data-v="tipo" class="on">Color por tipo</button><button data-v="comunidad">Por comunidad</button></div></div>
    <div class="pbody"><div class="kpis" style="grid-template-columns:1fr 1fr"><div class="kpi"><small>Nodos</small><b>${nodes.length}</b></div><div class="kpi"><small>Aristas</small><b>${edges.length}</b></div><div class="kpi acc"><small>Comunidades</small><b>${G.ncomm}</b><em>propagación de etiquetas</em></div></div>
    <h4 style="margin:12px 0 6px">Nodos puente (PageRank)</h4>${central.map(n => `<div class="row spread small" style="padding:4px 0;border-bottom:1px solid var(--line);cursor:pointer" data-n="${esc(n.id)}"><span><i class="dot" style="background:${color(n)}"></i> ${esc(n.label.slice(0, 40))}</span><span class="mono">${n.pr.toFixed(2)}</span></div>`).join('')}
    <p class="tiny mut" style="margin-top:8px">Cada proyecto enlaza sus 6 mejores programas elegibles y sus 5 mejores socios según los motores. Un programa o socio compartido por muchos proyectos es una palanca transversal.</p></div>`
  left.querySelector('#rq').oninput = e => st.q = norm(e.target.value)
  left.querySelector('#rt').onclick = e => { const t = e.target.closest('[data-t]')?.dataset.t; if (!t) return; st.show[t] = !st.show[t]; e.target.closest('[data-t]').style.opacity = st.show[t] ? 1 : .35; st.alpha = .5 }
  left.querySelector('#rc').onclick = e => { const b = e.target.closest('button'); if (!b) return; st.color = b.dataset.v; left.querySelectorAll('#rc button').forEach(x => x.classList.toggle('on', x === b)) }
  left.querySelectorAll('[data-n]').forEach(el => el.onclick = () => select(G.idx.get(el.dataset.n), true))
  function select(n, center) {
    st.sel = n
    if (!n) { right.innerHTML = `<div class="phead"><div class="eyebrow">Inspector</div><h3 style="margin-top:4px">Selecciona un nodo</h3></div><div class="pbody"><p class="small mut">Arrastra nodos o el lienzo; rueda para acercar.</p></div>`; return }
    if (center) { st.ox = -n.x * st.k; st.oy = -n.y * st.k }
    const nb = [...new Set(n.adj)].sort((a, b) => b.pr - a.pr)
    right.innerHTML = `<div class="phead"><div class="eyebrow">${TYPE[n.type][1]} · grado ${n.deg} · PageRank ${n.pr.toFixed(2)}</div><h3 style="margin-top:4px">${esc(n.label)}</h3>${n.type !== 'capa' && n.type !== 'sector' ? '<button class="btn sm pri" id="ro" style="margin-top:8px">Abrir ficha</button>' : ''}</div><div class="pbody"><h4>Conexiones (${nb.length})</h4>${nb.map(m => `<div class="row small" style="padding:4px 0;border-bottom:1px solid var(--line);cursor:pointer" data-n="${esc(m.id)}"><i class="dot" style="background:${color(m)}"></i><span>${esc(m.label.slice(0, 60))}</span></div>`).join('')}</div>`
    right.querySelector('#ro')?.addEventListener('click', () => n.type === 'programa' ? openPrograma(n.p.id) : n.type === 'partner' ? openPartner(n.pt.id) : openProyecto(n.pr?.id || n.id))
    right.querySelectorAll('[data-n]').forEach(el => el.onclick = () => select(G.idx.get(el.dataset.n), true))
  }
  function tick() {
    const vis = nodes.filter(n => st.show[n.type]), a = st.alpha
    for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) { const p = vis[i], q = vis[j], dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy + 0.01; if (d2 > 90000) continue; const f = 260 * a / d2, d = Math.sqrt(d2); p.vx -= dx / d * f; p.vy -= dy / d * f; q.vx += dx / d * f; q.vy += dy / d * f }
    for (const e of edges) { if (!st.show[e.a.type] || !st.show[e.b.type]) continue; const dx = e.b.x - e.a.x, dy = e.b.y - e.a.y, d = Math.hypot(dx, dy) || 1, L = 70, f = (d - L) * 0.02 * e.w * a; e.a.vx += dx / d * f; e.a.vy += dy / d * f; e.b.vx -= dx / d * f; e.b.vy -= dy / d * f }
    for (const n of vis) { n.vx -= n.x * 0.002 * a; n.vy -= n.y * 0.002 * a; if (n === st.drag) continue; n.vx *= 0.84; n.vy *= 0.84; n.x += n.vx; n.y += n.vy }
    st.alpha = Math.max(0.02, st.alpha * 0.994)
  }
  for (let i = 0; i < 300; i++) tick()
  st.alpha = 0.2
  let W = 0, H = 0, dpr = 1; const resize = () => { dpr = Math.min(2, devicePixelRatio); W = root.clientWidth; H = root.clientHeight; cv.width = W * dpr; cv.height = H * dpr }
  const ro = new ResizeObserver(() => { resize(); dirty = true }); ro.observe(root); resize()
  const toS = n => [W / 2 + st.ox + n.x * st.k, H / 2 + st.oy + n.y * st.k]
  let TC = themeColors()
  function draw() {
    TC = themeColors()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H)
    const f = st.hover || st.sel, nb = f ? new Set([f, ...f.adj]) : null, q = st.q.trim()
    for (const e of edges) { if (!st.show[e.a.type] || !st.show[e.b.type]) continue; const on = f && (e.a === f || e.b === f), [x1, y1] = toS(e.a), [x2, y2] = toS(e.b); ctx.strokeStyle = on ? TC.on : f ? TC.dim : TC.edge; ctx.lineWidth = on ? 1.6 : 1; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke() }
    for (const n of nodes) {
      if (!st.show[n.type]) continue
      const [x, y] = toS(n), r = radius(n) * Math.sqrt(st.k), dim = (nb && !nb.has(n)) || (q && !norm(n.label).includes(q))
      ctx.globalAlpha = dim ? 0.12 : 1; ctx.fillStyle = color(n); ctx.beginPath()
      if (n.type === 'proyecto') { ctx.rect(x - r, y - r, 2 * r, 2 * r) } else if (n.type === 'capa') { ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath() } else ctx.arc(x, y, r, 0, 7)
      ctx.fill(); if (n === st.sel) { ctx.strokeStyle = TC.txt; ctx.lineWidth = 2; ctx.stroke() }
      if (!dim && (n.type !== 'partner' && n.type !== 'programa' || n === f || (nb && nb.has(n)) || st.k > 1.5 || (q && norm(n.label).includes(q)))) { ctx.fillStyle = TC.txt; ctx.font = (n.type === 'proyecto' || n.type === 'capa' ? '600 11.5px ' : '10.5px ') + 'Segoe UI, system-ui'; ctx.fillText(n.label.slice(0, 38), x + r + 3, y + 4) }
    }
    ctx.globalAlpha = 1
  }
  let raf, alive = true, dirty = true
  for (const ev of ['pointermove', 'pointerdown', 'pointerup', 'wheel', 'click', 'input', 'change']) root.addEventListener(ev, () => { dirty = true }, true)
  const loop = () => { if (!alive) return; raf = requestAnimationFrame(loop); if (st.alpha > 0.021 || st.drag) { tick(); dirty = true } if (dirty) { draw(); dirty = false } }; loop()
  const at = ev => { const r = cv.getBoundingClientRect(), mx = ev.clientX - r.left, my = ev.clientY - r.top; let b = null, bd = 1e9; for (const n of nodes) { if (!st.show[n.type]) continue; const [x, y] = toS(n), d = Math.hypot(x - mx, y - my); if (d < Math.max(8, radius(n) * Math.sqrt(st.k) + 3) && d < bd) { bd = d; b = n } } return b }
  let pan = null, moved = false
  cv.addEventListener('pointerdown', e => { const n = at(e); moved = false; if (n) { st.drag = n; st.alpha = Math.max(st.alpha, 0.3) } else pan = [e.clientX, e.clientY, st.ox, st.oy]; cv.setPointerCapture(e.pointerId) })
  cv.addEventListener('pointermove', e => { if (st.drag) { moved = true; const r = cv.getBoundingClientRect(); st.drag.x = (e.clientX - r.left - W / 2 - st.ox) / st.k; st.drag.y = (e.clientY - r.top - H / 2 - st.oy) / st.k; return } if (pan) { moved = true; st.ox = pan[2] + e.clientX - pan[0]; st.oy = pan[3] + e.clientY - pan[1]; return } const n = at(e); st.hover = n; cv.style.cursor = n ? 'pointer' : 'grab'; tip(n ? `<b>${esc(n.label)}</b>${TYPE[n.type][1]} · grado ${n.deg}` : null, e) })
  cv.addEventListener('pointerup', e => { if (!moved) select(at(e)); st.drag = null; pan = null })
  cv.addEventListener('pointerleave', () => { st.hover = null; tip(null) })
  cv.addEventListener('wheel', e => { e.preventDefault(); const f = Math.exp(-e.deltaY * 0.0015), r = cv.getBoundingClientRect(), mx = e.clientX - r.left - W / 2, my = e.clientY - r.top - H / 2; st.ox = mx - (mx - st.ox) * f; st.oy = my - (my - st.oy) * f; st.k = Math.max(0.2, Math.min(6, st.k * f)) }, { passive: false })
  select(null)
  return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); tip(null) }
}
