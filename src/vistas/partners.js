// Sala Partners y alianzas: cribado multicriterio, mapa semántico y constructor de consorcios.
import { h, esc, num, store, download, csv, debounce } from '../util.js'
import { C, engine, TIPO_COL, CAPA_CORTA, PROY } from '../engine.js'
import { ROLES, DEFAULT_W, buildConsortium } from '../ia/partners.js'
import { CCAA } from '../ia/texto.js'
import { openPartner, openPrograma } from '../fichas.js'
import { tip } from '../ui.js'

const W_LAB = { sem: 'Encaje semántico', capa: 'Capas CUEVA', rol: 'Rol necesario', terr: 'Territorio', evid: 'Evidencia', rel: 'Relación existente', red: 'Centralidad en red' }
const ORIGENES = ['Corte PERTE', 'Atlas 04', 'Ecosistema', 'RII', 'ANDECE']
export function mountPartners(stage) {
  const page = h('div', { class: 'page grid-bg' }); stage.append(page)
  const M = engine()
  const st = store.state.part ||= { q: '', proy: 'p-dpp-construccion', roles: null, terr: null, orig: new Set(['Corte PERTE', 'Atlas 04', 'Ecosistema']), tipo: '', w: { ...DEFAULT_W }, tab: 'ranking', n: 40, slots: null, sel: null }
  const proy = () => PROY.get(st.proy)
  const objective = () => { const p = proy(); return { profile: st.q.trim() ? { ...(p || {}), texto: st.q + '. ' + (p?.texto || '') } : p || { texto: st.q }, capas: p?.capas, roles: st.roles ?? p?.roles ?? [], territorio: st.terr === null ? p?.territorio : st.terr || null } }
  function ranking() { return M.partnersFor(objective(), st.w).filter(x => st.orig.has(x.p.origen) && (!st.tipo || x.p.tipo === st.tipo)) }

  function render() {
    const t0 = performance.now(), R = ranking(), ms = performance.now() - t0, o = objective()
    const tipos = [...new Set(C.partners.filter(p => st.orig.has(p.origen)).map(p => p.tipo))].sort()
    page.innerHTML = `<div class="eyebrow">Motor de alianzas · ${num(C.partners.length)} entidades · corte PERTE, Atlas 04, ecosistema de I+D, RII y ANDECE</div>
    <h1 style="margin:6px 0 14px">¿Con quién aliarse?</h1>
    <div class="grid3" style="grid-template-columns:300px 1fr;align-items:start">
      <div class="card" style="position:sticky;top:0">
        <label class="fld"><span>Objetivo</span><select id="po"><option value="">Búsqueda libre</option>${C.proyectos.map(p => `<option value="${p.id}" ${p.id === st.proy ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></label>
        <input type="search" id="pq" value="${esc(st.q)}" placeholder="Qué buscas en un socio…" style="width:100%;margin-top:8px">
        <label class="fld" style="margin-top:8px"><span>Territorio preferente</span><select id="pt"><option value="" ${!o.territorio ? 'selected' : ''}>Cualquiera</option>${CCAA.map(c => `<option ${c === o.territorio ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
        <h4 style="margin-top:12px">Roles que se necesitan</h4><div class="col" style="gap:4px;margin-top:6px">${Object.keys(ROLES).map(r => `<label class="row small" title="${esc(ROLES[r])}"><input type="checkbox" data-r="${esc(r)}" ${o.roles.includes(r) ? 'checked' : ''}> ${esc(r)}</label>`).join('')}</div>
        <h4 style="margin-top:12px">Fuentes</h4><div class="row wrap" style="margin-top:6px">${ORIGENES.map(x => `<button class="btn sm ${st.orig.has(x) ? 'on' : ''}" data-or="${x}">${x}</button>`).join('')}</div>
        <label class="fld" style="margin-top:10px"><span>Tipo</span><select id="ptp"><option value="">Todos</option>${tipos.map(t => `<option ${t === st.tipo ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
        <h4 style="margin-top:12px">Pesos del cribado</h4>${Object.entries(W_LAB).map(([k, l]) => `<label class="fld" style="margin-top:4px"><span>${l} <b>${st.w[k]}</b></span><input type="range" min="0" max="50" value="${st.w[k]}" data-w="${k}"></label>`).join('')}
        <button class="btn sm" id="pw" style="margin-top:8px">Pesos por defecto</button></div>
      <div><div class="row spread" style="margin-bottom:10px"><div class="seg" id="ptab">${[['ranking', 'Ranking'], ['mapa', 'Mapa semántico'], ['consorcio', 'Constructor de consorcio']].map(([k, n]) => `<button data-v="${k}" class="${st.tab === k ? 'on' : ''}">${n}</button>`).join('')}</div><span class="tiny dim">${R.length} candidatos · ${num(ms)} ms · <button class="btn sm" id="pcsv">CSV</button></span></div>
        <div id="pbody"></div></div></div>`
    const body = page.querySelector('#pbody')
    if (st.tab === 'ranking') body.innerHTML = R.slice(0, st.n).map((x, i) => rowHtml(x, i)).join('') + (R.length > st.n ? `<button class="btn" id="pmore" style="width:100%">Ver más</button>` : '')
    if (st.tab === 'mapa') body.innerHTML = mapa(R)
    if (st.tab === 'consorcio') body.innerHTML = consorcio(R, o)
    bind(R)
  }
  const bar = (parts) => { const tot = Object.values(st.w).reduce((a, b) => a + b, 0) || 1, cols = { sem: '#19d3b5', capa: '#4aa8ff', rol: '#ff8a3d', terr: '#ffd27a', evid: '#7fe07a', rel: '#ff5d8a', red: '#b38bff' }; return `<div class="stack" title="Composición de la puntuación">${Object.keys(W_LAB).map(k => `<i style="width:${st.w[k] * parts[k] / tot * 100}%;background:${cols[k]}" title="${W_LAB[k]} ${(parts[k] * 100).toFixed(0)} %"></i>`).join('')}</div>` }
  function rowHtml(x, i) {
    const p = x.p, lay = M.ptLay.get(p.id)
    return `<div class="card" style="padding:10px 14px;margin-bottom:7px"><div class="row" style="gap:12px"><div style="width:44px;text-align:center"><div class="mono" style="font-size:18px;font-weight:600;color:var(--acc)">${Math.round(x.s * 100)}</div><div class="tiny dim">#${i + 1}</div></div>
      <div class="grow"><div class="row wrap" style="gap:6px"><b style="cursor:pointer" data-p="${esc(p.id)}">${esc(p.nombre)}</b><span class="pill" style="color:${TIPO_COL[p.tipo] || '#ccc'}">${esc(p.tipo)}</span>${p.relacion ? `<span class="pill acc2">relación · etapa ${p.relacion}</span>` : ''}${p.score != null ? `<span class="pill acc">termómetro ${p.score}</span>` : ''}${p.knock ? '' : ''}</div>
        <div class="small mut">${esc(p.territorio || p.pais || '')}${p.municipio ? ' · ' + esc(p.municipio) : ''} · ${esc(p.origen)} · roles: ${esc(x.roles.join(', '))}</div>
        <div style="margin-top:6px">${bar(x.parts || {})}</div></div>
      <div style="width:150px">${lay.map((v, j) => `<div class="row tiny" style="gap:4px;line-height:1.1"><span class="dim" style="width:72px">${CAPA_CORTA[j]}</span><div class="bar grow" style="height:4px"><i style="width:${v * 100}%"></i></div></div>`).join('')}</div></div></div>`
  }
  function mapa(R) {
    const sc = new Map(R.map(x => [x.p.id, x.s])), pts = Object.entries(C.mapaPartners).filter(([id]) => sc.has(id))
    const xs = pts.map(p => p[1][0]), ys = pts.map(p => p[1][1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
    const W = 900, H = 600, X = v => 30 + (v - x0) / (x1 - x0 || 1) * (W - 60), Y = v => 30 + (v - y0) / (y1 - y0 || 1) * (H - 60)
    const cc = ['#19d3b5', '#ff8a3d', '#4aa8ff', '#b38bff', '#ffd27a', '#7fe07a', '#ff5d8a', '#5ce1ff']
    const cent = C.clusters.map(c => { const m = pts.filter(p => p[1][2] === c.id); return m.length ? [m.reduce((a, p) => a + X(p[1][0]), 0) / m.length, m.reduce((a, p) => a + Y(p[1][1]), 0) / m.length, c] : null }).filter(Boolean)
    return `<div class="card" style="padding:8px"><svg class="chart" viewBox="0 0 ${W} ${H}" style="background:var(--mapbg);border-radius:10px">
      ${pts.map(([id, [x, y, c]]) => { const s = sc.get(id), p = C.partners.find(q => q.id === id); return `<circle cx="${X(x)}" cy="${Y(y)}" r="${3 + s * 9}" fill="${cc[c]}" fill-opacity="${0.25 + s * 0.75}" stroke="${s > 0.6 ? '#fff' : 'none'}" stroke-width="1" data-p="${esc(id)}" style="cursor:pointer"><title>${esc(p.nombre + ' · ' + p.tipo + ' · ' + Math.round(s * 100))}</title></circle>` }).join('')}
      ${cent.map(([x, y, c]) => `<text x="${x}" y="${y}" text-anchor="middle" style="fill:var(--txt);font-weight:600;font-size:12px;paint-order:stroke;stroke:var(--bg);stroke-width:4px">${esc(c.top.slice(0, 3).join(' · '))}</text>`).join('')}</svg>
      <p class="tiny mut">t-SNE (perplejidad 16) de los vectores semánticos de ${pts.length} entidades; color = grupo de k-medias (k = 8), etiquetas = términos más característicos (tf-idf) de cada grupo; tamaño y brillo = puntuación para el objetivo actual. Registros RII/ANDECE excluidos del mapa.</p></div>`
  }
  function consorcio(R, o) {
    st.slots ||= o.roles.length ? [...o.roles] : ['Cliente piloto', 'Centro de I+D', 'Socio industrial']
    const cands = R.filter(x => x.s > 0 && !['Registro RII', 'Directorio ANDECE'].includes(x.p.tipo)).slice(0, 220)
    const res = buildConsortium(cands, st.slots, { maxPerTerritorio: 2 })
    const lev = res.pick.filter(Boolean).flatMap(c => M.leverage(c.p, 4).map(r => ({ r, c }))).filter(x => x.r.p.consorcio !== 'No')
    const seen = new Set(), progs = lev.filter(x => !seen.has(x.r.p.id) && seen.add(x.r.p.id)).slice(0, 8)
    return `<div class="card"><div class="row spread"><h3>Consorcio propuesto · calidad ${Math.round(res.total * 100)}</h3><div class="row"><select id="pslot">${Object.keys(ROLES).map(r => `<option>${esc(r)}</option>`).join('')}</select><button class="btn sm" id="padd">Añadir plaza</button></div></div>
      <p class="small mut">Asignación voraz por plazas más escasas y mejora local por sustitución; un socio por plaza y como máximo dos por comunidad. Países: ${esc(res.paises.join(', '))}.</p>
      <table class="t" style="margin-top:8px"><tr><th>Plaza</th><th>Socio</th><th>Tipo</th><th>Territorio</th><th class="n">Punt.</th><th></th></tr>
      ${st.slots.map((s, i) => { const c = res.pick[i]; return `<tr><td><b>${esc(s)}</b><br><span class="tiny dim">${esc(ROLES[s])}</span></td><td>${c ? `<a href="#" data-p="${esc(c.p.id)}">${esc(c.p.nombre)}</a>` : '<span class="bad">Sin candidato</span>'}</td><td class="small">${esc(c?.p.tipo || '')}</td><td class="small">${esc(c?.p.territorio || c?.p.pais || '')}</td><td class="n">${c ? Math.round(c.s * 100) : '—'}</td><td><button class="btn sm ghost" data-del="${i}">✕</button></td></tr>` }).join('')}</table>
      ${res.faltan.length ? `<div class="note">Plazas sin cubrir con las fuentes activas: ${esc(res.faltan.join(', '))}. Activa «Ecosistema» o amplía el territorio.</div>` : ''}
      <div class="sep"></div><h4>Programas colaborativos que abre este consorcio</h4>${progs.map(x => `<div class="row spread small" style="padding:4px 0;border-bottom:1px solid var(--line)"><a href="#" data-g="${x.r.p.id}">${esc(x.r.p.nombre.slice(0, 80))}</a><span class="tiny mut">vía ${esc(x.c.p.nombre.slice(0, 30))} · ${esc(x.r.p.consorcio)}</span></div>`).join('') || '<p class="small mut">Sin programas colaborativos destacados para estos socios.</p>'}
      <p class="tiny dim" style="margin-top:10px">Propuesta para estudio interno: no presupone disponibilidad ni interés de las entidades.</p></div>`
  }
  function bind(R) {
    const $ = s => page.querySelector(s)
    $('#po').onchange = e => { st.proy = e.target.value; st.roles = null; st.terr = null; st.slots = null; render() }
    $('#pq').oninput = debounce(e => { st.q = e.target.value; const pos = e.target.selectionStart; render(); const n = $('#pq'); n.focus(); n.setSelectionRange(pos, pos) }, 280)
    $('#pt').onchange = e => { st.terr = e.target.value; render() }
    page.querySelectorAll('[data-r]').forEach(el => el.onchange = () => { const cur = new Set(objective().roles); el.checked ? cur.add(el.dataset.r) : cur.delete(el.dataset.r); st.roles = [...cur]; st.slots = null; render() })
    page.querySelectorAll('[data-or]').forEach(el => el.onclick = () => { const x = el.dataset.or; st.orig.has(x) ? st.orig.delete(x) : st.orig.add(x); render() })
    $('#ptp').onchange = e => { st.tipo = e.target.value; render() }
    page.querySelectorAll('[data-w]').forEach(el => el.onchange = () => { st.w[el.dataset.w] = +el.value; render() })
    $('#pw').onclick = () => { st.w = { ...DEFAULT_W }; render() }
    $('#ptab').onclick = e => { const b = e.target.closest('button'); if (b) { st.tab = b.dataset.v; render() } }
    $('#pmore')?.addEventListener('click', () => { st.n += 40; render() })
    page.querySelectorAll('[data-p]').forEach(el => el.addEventListener('click', e => { e.preventDefault(); openPartner(el.dataset.p) }))
    page.querySelectorAll('[data-g]').forEach(el => el.onclick = e => { e.preventDefault(); openPrograma(el.dataset.g) })
    $('#padd')?.addEventListener('click', () => { st.slots.push($('#pslot').value); render() })
    page.querySelectorAll('[data-del]').forEach(el => el.onclick = () => { st.slots.splice(+el.dataset.del, 1); render() })
    $('#pcsv').onclick = () => download('partners.csv', csv(R.slice(0, 500).map((x, i) => ({ i: i + 1, s: +(x.s * 100).toFixed(1), ...x.p, roles: x.roles.join(' | '), capas: M.ptLay.get(x.p.id).map(v => v.toFixed(2)).join(' ') })), [['Rango', 'i'], ['Puntuación', 's'], ['Entidad', 'nombre'], ['Tipo', 'tipo'], ['Origen', 'origen'], ['Territorio', 'territorio'], ['Municipio', 'municipio'], ['Roles', 'roles'], ['Encaje por capa (ID…API)', 'capas'], ['Fuente', 'url']]), 'text/csv;charset=utf-8')
  }
  render()
  return () => { }
}
