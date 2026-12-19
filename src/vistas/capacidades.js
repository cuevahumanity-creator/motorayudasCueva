// Sala Capacidades CUEVA OS: matriz capa × dominio, flujo capacidades → proyectos → ámbitos,
// explorador con financiación y socios sugeridos para cada capacidad, y brechas P0.
import { h, esc, num, store, download, csv, debounce } from '../util.js'
import { C, engine, CAPA_CORTA, AMBITO_COL, PERFILES } from '../engine.js'
import { openPrograma, openPartner, openProyecto } from '../fichas.js'

const STATE_COL = { OPERATIVA: '#3ddc84', PILOTO: '#19d3b5', PARCIAL: '#7fe0c9', 'DISEÑADA': '#4aa8ff', NUEVA: '#ffd27a', FUTURA: '#5d717c' }
const EV_W = { VERIFIED: 1, DECLARED: 0.6, INFERRED: 0.4, REQUIRES_VALIDATION: 0.3, NOT_FOUND: 0 }
const ST_W = { OPERATIVA: 1, PILOTO: 0.8, PARCIAL: 0.55, 'DISEÑADA': 0.3, NUEVA: 0.1, FUTURA: 0 }
export function mountCapacidades(stage) {
  const page = h('div', { class: 'page grid-bg' }); stage.append(page)
  const M = engine(), L = C.capacidades.lista, capas = C.capacidades.capas
  const groups = [...new Set(L.map(c => c.group))]
  const st = store.state.caps ||= { layer: '', group: '', state: '', ev: '', pri: '', q: '', sel: null }
  const cueva = PERFILES[0]
  const fundCache = new Map()
  const fundFor = c => { if (!fundCache.has(c.id)) fundCache.set(c.id, M.ayudas({ ...cueva, texto: `${c.title}. ${c.desc}. ${c.rationale}. ${cueva.texto}` }).rows.filter(r => !r.cribado.length).slice(0, 4)); return fundCache.get(c.id) }

  function matrix() {
    const W = 980, cw = (W - 190) / capas.length, rh = 26, H = groups.length * rh + 46
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H}">`
    capas.forEach((c, j) => s += `<text x="${190 + j * cw + cw / 2}" y="16" text-anchor="middle" style="font-weight:600;fill:#e2ecf0">${CAPA_CORTA[j]}</text><text x="${190 + j * cw + cw / 2}" y="30" text-anchor="middle" style="font-size:9.5px">${esc(c.motor)}</text>`)
    groups.forEach((g, i) => {
      s += `<text x="0" y="${46 + i * rh + 16}">${esc(g)}</text>`
      capas.forEach((c, j) => {
        const cell = L.filter(x => x.group === g && x.layer === c.id); if (!cell.length) return
        const mat = cell.reduce((a, x) => a + ST_W[x.state] * 0.6 + EV_W[x.evidence] * 0.4, 0) / cell.length
        const r = Math.min(cw, rh) / 2 - 2, rr = Math.max(4, r * Math.sqrt(cell.length / 14))
        s += `<circle cx="${190 + j * cw + cw / 2}" cy="${46 + i * rh + 12}" r="${rr}" fill="hsl(${160 * mat + 10},70%,${38 + mat * 14}%)" data-cell="${esc(g)}|${c.id}" style="cursor:pointer"><title>${esc(g + ' × ' + c.id)} · ${cell.length} capacidades · madurez ${(mat * 100).toFixed(0)} %</title></circle><text x="${190 + j * cw + cw / 2}" y="${46 + i * rh + 16}" text-anchor="middle" style="fill:#061018;font-weight:700;font-size:10px;pointer-events:none">${cell.length}</text>`
      })
    })
    return s + '</svg>'
  }
  // Flujo: capas → proyectos → ámbitos (bandas Bézier proporcionales)
  function flow() {
    const W = 980, H = 460, col = [20, 420, 820], bw = 140
    const P = C.proyectos, amb = ['UE', 'Internacional', 'Nacional', 'Regional']
    const l2p = [], p2a = []
    P.forEach(pr => { pr.capas.forEach(i => l2p.push([i, pr.id, 1])); const rows = M.ayudas(pr).rows.filter(r => !r.cribado.length).slice(0, 10); amb.forEach(a => { const n = rows.filter(r => r.p.ambito === a).length; if (n) p2a.push([pr.id, a, n / 10 * pr.capas.length]) }) })
    const sumBy = (arr, k) => arr.reduce((m, e) => (m.set(e[k], (m.get(e[k]) || 0) + e[2]), m), new Map())
    const lt = sumBy(l2p, 0), pt = new Map(P.map(p => [p.id, p.capas.length])), at = sumBy(p2a, 1)
    const tot = [...lt.values()].reduce((a, b) => a + b, 0), sc = (H - 40 - 8 * 18) / tot
    const place = (keys, sizes) => { let y = 10; const m = new Map(); for (const k of keys) { const hh = (sizes.get(k) || 0) * sc; m.set(k, { y, h: hh, off: 0, offIn: 0 }); y += hh + 8 } return m }
    const Lp = place(capas.map((_, i) => i), lt), Pp = place(P.map(p => p.id), pt), Ap = place(amb, at)
    const asc = tot / [...at.values()].reduce((a, b) => a + b, 0) // reescala ámbitos a la misma altura total
    let y = 10; for (const a of amb) { const o = Ap.get(a); o.h = (at.get(a) || 0) * sc * asc; o.y = y; y += o.h + 30 }
    const band = (x1, a, x2, b, hh, c) => `<path d="M${x1},${a} C${(x1 + x2) / 2},${a} ${(x1 + x2) / 2},${b} ${x2},${b} L${x2},${b + hh} C${(x1 + x2) / 2},${b + hh} ${(x1 + x2) / 2},${a + hh} ${x1},${a + hh}Z" fill="${c}" fill-opacity=".28" stroke="${c}" stroke-opacity=".35"/>`
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H}">`
    const lc = i => `hsl(${170 + i * 22},65%,55%)`
    for (const [i, pid, v] of l2p) { const a = Lp.get(i), b = Pp.get(pid), hh = v * sc; s += band(col[0] + bw, a.y + a.off, col[1], b.y + b.offIn, hh, lc(i)); a.off += hh; b.offIn += hh }
    for (const [pid, am, v] of p2a) { const a = Pp.get(pid), b = Ap.get(am), hh = v * sc, hb = v * sc * asc; s += `<path d="M${col[1] + bw},${a.y + a.off} C${(col[1] + bw + col[2]) / 2},${a.y + a.off} ${(col[1] + bw + col[2]) / 2},${b.y + b.off} ${col[2]},${b.y + b.off} L${col[2]},${b.y + b.off + hb} C${(col[1] + bw + col[2]) / 2},${b.y + b.off + hb} ${(col[1] + bw + col[2]) / 2},${a.y + a.off + hh} ${col[1] + bw},${a.y + a.off + hh}Z" fill="${AMBITO_COL[am]}" fill-opacity=".25"/>`; a.off += hh; b.off += hb }
    capas.forEach((c, i) => { const o = Lp.get(i); s += `<rect x="${col[0]}" y="${o.y}" width="${bw}" height="${Math.max(2, o.h)}" rx="3" fill="${lc(i)}"/><text x="${col[0] + 6}" y="${o.y + o.h / 2 + 4}" style="fill:#061018;font-weight:700">${CAPA_CORTA[i]}</text>` })
    P.forEach(p => { const o = Pp.get(p.id); s += `<rect x="${col[1]}" y="${o.y}" width="${bw}" height="${Math.max(2, o.h)}" rx="3" fill="#1c3342" stroke="#2f5568" data-proy="${p.id}" style="cursor:pointer"/><text x="${col[1] + 5}" y="${o.y + o.h / 2 + 4}" style="fill:var(--txt);font-size:9.5px;pointer-events:none">${esc(p.nombre.slice(0, 26))}</text>` })
    amb.forEach(a => { const o = Ap.get(a); s += `<rect x="${col[2]}" y="${o.y}" width="${bw}" height="${Math.max(2, o.h)}" rx="3" fill="${AMBITO_COL[a]}"/><text x="${col[2] + 8}" y="${o.y + o.h / 2 + 4}" style="fill:#061018;font-weight:700">${a}</text>` })
    return s + '</svg>'
  }
  let mtx, flw
  function render() {
    mtx ||= matrix(); flw ||= flow()
    const rows = L.filter(c => (!st.layer || c.layer === st.layer) && (!st.group || c.group === st.group) && (!st.state || c.state === st.state) && (!st.ev || c.evidence === st.ev) && (!st.pri || c.priority === st.pri) && (!st.q || (c.title + ' ' + c.desc).toLowerCase().includes(st.q.toLowerCase())))
    const mat = L.reduce((a, x) => a + ST_W[x.state] * 0.6 + EV_W[x.evidence] * 0.4, 0) / L.length
    const gaps = L.filter(c => c.priority.startsWith('P0') && ['NOT_FOUND', 'REQUIRES_VALIDATION', 'INFERRED'].includes(c.evidence))
    const sel = st.sel && L.find(c => c.id === st.sel)
    const opt = (k, list, lab) => `<select data-f="${k}"><option value="">${lab}</option>${list.map(v => `<option ${v === st[k] ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>`
    page.innerHTML = `<div class="eyebrow">CUEVA OS · Capability Control Plane v0.4.1 (Atlas 04) · ${L.length} capacidades</div><h1 style="margin:6px 0 14px">Capacidades de producto y su financiación</h1>
    <div class="kpis"><div class="kpi acc"><small>Madurez ponderada</small><b>${(mat * 100).toFixed(1)} %</b><em>estado 60 % · evidencia 40 %</em></div><div class="kpi"><small>Evidencia verificada</small><b>${L.filter(c => c.evidence === 'VERIFIED').length}</b><em>${(L.filter(c => c.evidence === 'VERIFIED').length / L.length * 100).toFixed(0)} % del mapa</em></div><div class="kpi"><small>Sin localizar</small><b>${L.filter(c => c.evidence === 'NOT_FOUND').length}</b><em>evidencia NOT_FOUND</em></div><div class="kpi acc2"><small>Brechas P0</small><b>${gaps.length}</b><em>núcleo sin evidencia suficiente</em></div><div class="kpi"><small>Operativas o piloto</small><b>${L.filter(c => ['OPERATIVA', 'PILOTO'].includes(c.state)).length}</b></div></div>
    <div class="card" style="margin-top:14px"><h3>Matriz capa × dominio</h3>${mtx}<p class="tiny mut">Tamaño = número de capacidades; color = madurez (rojo bajo, verde alto). Pulsa un círculo para filtrar el explorador.</p></div>
    <div class="card" style="margin-top:14px"><h3>Del producto a la financiación</h3>${flw}<p class="tiny mut">Capas de CUEVA OS → proyectos que las usan → ámbito de los diez mejores programas elegibles de cada proyecto. Pulsa un proyecto para abrir su ficha.</p></div>
    <div class="grid2" style="margin-top:14px;grid-template-columns:1.4fr 1fr;align-items:start">
      <div class="card"><div class="row wrap spread"><h3>Explorador · ${rows.length}</h3><div class="row wrap">${opt('layer', capas.map(c => c.id), 'Capa')}${opt('group', groups, 'Dominio')}${opt('state', Object.keys(ST_W), 'Estado')}${opt('ev', Object.keys(EV_W), 'Evidencia')}${opt('pri', [...new Set(L.map(c => c.priority))], 'Prioridad')}<input type="search" id="cq" value="${esc(st.q)}" placeholder="Buscar"><button class="btn sm" id="ccsv">CSV</button></div></div>
        <div style="max-height:560px;overflow:auto;margin-top:8px"><table class="t"><tr><th>ID</th><th>Capacidad</th><th>Estado</th><th>Evidencia</th><th>Prioridad</th></tr>${rows.map(c => `<tr class="click ${c.id === st.sel ? 'sel' : ''}" data-c="${c.id}"><td class="mono tiny">${c.id.slice(-3)}</td><td><b class="small">${esc(c.title)}</b><br><span class="tiny mut">${esc(c.desc)}</span></td><td><span class="pill" style="color:${STATE_COL[c.state]}">${esc(c.state)}</span></td><td class="small">${esc(c.evidence)}</td><td class="small">${esc(c.priority)}</td></tr>`).join('')}</table></div></div>
      <div class="card" style="position:sticky;top:0">${sel ? detail(sel) : `<h3>Brechas P0</h3><p class="small mut">Capacidades de prioridad P0 cuya evidencia no está verificada. Selecciona una para ver financiación y socios que podrían cerrarla.</p>${gaps.slice(0, 18).map(c => `<div class="row spread small" style="padding:4px 0;border-bottom:1px solid var(--line);cursor:pointer" data-c="${c.id}"><span>${esc(c.title)}</span><span class="tiny dim">${esc(c.evidence)}</span></div>`).join('')}`}</div></div>`
    bind()
  }
  function detail(c) {
    const f = fundFor(c), li = capas.findIndex(x => x.id === c.layer)
    const pts = M.partnersFor({ texto: c.title + '. ' + c.desc, capas: [li], roles: ['Centro de I+D', 'Validación y ensayo', 'Cliente piloto'] }).filter(x => !['Registro RII', 'Directorio ANDECE'].includes(x.p.tipo)).slice(0, 5)
    const proys = C.proyectos.filter(p => p.capas.includes(li))
    return `<div class="eyebrow">${esc(c.id)} · ${esc(c.layer)}</div><h3 style="margin-top:4px">${esc(c.title)}</h3><p class="small">${esc(c.desc)}</p>
      <dl class="kv"><dt>Grupo</dt><dd>${esc(c.group)}</dd><dt>Origen</dt><dd>${esc(c.origin)}</dd><dt>Estado</dt><dd>${esc(c.state)} · ${esc(c.evidence)} · ${esc(c.priority)}</dd><dt>Justificación</dt><dd>${esc(c.rationale)}</dd><dt>Acción</dt><dd>${esc(c.action)}</dd></dl>
      <h4>Financiación para madurarla (perfil CUEVA)</h4>${f.map(r => `<div class="row spread small" style="padding:4px 0;border-bottom:1px solid var(--line)"><a href="#" data-g="${r.p.id}">${esc(r.p.nombre.slice(0, 60))}</a><span style="color:${AMBITO_COL[r.p.ambito]}" class="tiny">${r.p.ambito}</span></div>`).join('')}
      <h4 style="margin-top:10px">Socios para validarla</h4>${pts.map(x => `<div class="row spread small" style="padding:4px 0;border-bottom:1px solid var(--line)"><a href="#" data-p="${esc(x.p.id)}">${esc(x.p.nombre.slice(0, 46))}</a><span class="tiny mut">${esc(x.p.tipo)}</span></div>`).join('')}
      <h4 style="margin-top:10px">Proyectos que la usan</h4>${proys.map(p => `<a href="#" data-pr="${p.id}" class="small" style="display:block;padding:2px 0">${esc(p.nombre)}</a>`).join('') || '<p class="small mut">Ninguno de los proyectos definidos.</p>'}
      <button class="btn sm" id="cback" style="margin-top:10px">Volver a brechas</button>`
  }
  function bind() {
    page.querySelectorAll('[data-f]').forEach(el => el.onchange = () => { st[el.dataset.f] = el.value; render() })
    const q = page.querySelector('#cq'); q.oninput = debounce(() => { st.q = q.value; const p = q.selectionStart; render(); const n = page.querySelector('#cq'); n.focus(); n.setSelectionRange(p, p) }, 220)
    page.querySelectorAll('[data-c]').forEach(el => el.onclick = () => { st.sel = el.dataset.c; render() })
    page.querySelectorAll('[data-cell]').forEach(el => el.onclick = () => { const [g, l] = el.dataset.cell.split('|'); st.group = g; st.layer = l; render() })
    page.querySelectorAll('[data-g]').forEach(el => el.onclick = e => { e.preventDefault(); openPrograma(el.dataset.g) })
    page.querySelectorAll('[data-p]').forEach(el => el.onclick = e => { e.preventDefault(); openPartner(el.dataset.p) })
    page.querySelectorAll('[data-pr], [data-proy]').forEach(el => el.addEventListener('click', e => { e.preventDefault(); openProyecto(el.dataset.pr || el.dataset.proy) }))
    page.querySelector('#cback')?.addEventListener('click', () => { st.sel = null; render() })
    page.querySelector('#ccsv').onclick = () => download('capacidades.csv', csv(L, [['ID', 'id'], ['Grupo', 'group'], ['Capacidad', 'title'], ['Descripción', 'desc'], ['Capa', 'layer'], ['Origen', 'origin'], ['Estado', 'state'], ['Evidencia', 'evidence'], ['Prioridad', 'priority'], ['Acción', 'action']]), 'text/csv;charset=utf-8')
  }
  render()
  return () => { }
}
