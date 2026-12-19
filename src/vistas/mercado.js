// Sala Mercado y sectores: atractivo por sector, embudo de expedientes y matriz sector × ámbito.
import { h, esc, num, num2, store, D } from '../util.js'
import { C, engine, AMBITO_COL, sectorName, SECTORES, PERFILES, CAPA_CORTA } from '../engine.js'
import { tokens, conceptos } from '../ia/texto.js'
import { cos } from '../ia/vectores.js'
import { openPartner, openPrograma, openProyecto } from '../fichas.js'
import { scatter } from '../charts.js'

// sector del Atlas → sectores controlados
const ATLAS_SECT = { 'Puertos y administraciones': ['puertos-logistica', 'ciudad-administracion'], 'Fabricantes y producto': ['construccion-industrializada', 'industria-manufactura'], 'Promoción y producción': ['vivienda', 'construccion-industrializada'], 'Vivienda NANCA': ['vivienda'], 'Consultoría y otros sectores': ['agroalimentario-ganaderia', 'economia-circular', 'materiales-plasticos'] }
export function mountMercado(stage) {
  const page = h('div', { class: 'page grid-bg' }); stage.append(page)
  const M = engine(); M.preparePartners()
  const st = store.state.merc ||= { sel: 'construccion-industrializada' }
  const sectors = Object.keys(SECTORES).filter(s => s !== 'transversal')
  // sector de cada partner por conceptos de su texto
  const partSect = new Map()
  for (const p of C.partners) {
    if (['Registro RII', 'Directorio ANDECE'].includes(p.tipo)) { partSect.set(p.id, ['construccion-industrializada']); continue }
    if (p.sectores?.length) { partSect.set(p.id, p.sectores); continue }
    if (p.sector && ATLAS_SECT[p.sector]) { partSect.set(p.id, ATLAS_SECT[p.sector]); continue }
    const c = conceptos('', tokens(p.texto + ' ' + p.nombre)), s = sectors.filter(sec => SECTORES[sec][1].some(k => c.has(k)))
    partSect.set(p.id, s.length ? s : ['construccion-industrializada'])
  }
  const cueva = M.query(PERFILES[0])
  const sectVec = Object.fromEntries(sectors.map(s => [s, M.emb.doc(tokens(SECTORES[s][0] + ' ' + SECTORES[s][1].join(' ')))]))
  const stats = sectors.map(s => {
    const progs = C.programas.filter(p => (p.sectores || []).includes(s)), progT = C.programas.filter(p => (p.sectores || []).includes('transversal'))
    const parts = C.partners.filter(p => partSect.get(p.id).includes(s) && !['Registro RII', 'Directorio ANDECE'].includes(p.tipo))
    const exps = C.atlas.nodes.filter(n => n.kind === 'Oportunidad' && (ATLAS_SECT[n.sector] || []).includes(s))
    const proys = C.proyectos.filter(p => p.sectores.includes(s))
    const fit = Math.max(0, cos(cueva.vec, sectVec[s]))
    return { s, progs, nT: progT.length, parts, exps, proys, fit, funnel: exps.reduce((a, n) => a + (n.funnel || 0), 0), amb: Object.fromEntries(['UE', 'Internacional', 'Nacional', 'Regional'].map(a => [a, progs.filter(p => p.ambito === a).length])) }
  })
  const mx = k => Math.max(1, ...stats.map(x => typeof x[k] === 'number' ? x[k] : x[k].length))
  for (const x of stats) x.idx = (0.3 * x.progs.length / mx('progs') + 0.2 * x.parts.length / mx('parts') + 0.2 * x.funnel / mx('funnel') + 0.15 * x.proys.length / mx('proys') + 0.15 * x.fit / mx('fit')) * 100
  stats.sort((a, b) => b.idx - a.idx)

  function render() {
    const S = stats.find(x => x.s === st.sel) || stats[0]
    const exps = C.atlas.nodes.filter(n => n.kind === 'Oportunidad').sort((a, b) => (b.funnel || 0) - (a.funnel || 0))
    const fichas = D.fichas, plantas = fichas.filter(f => f.origen === 'Planta A02').length
    page.innerHTML = `<div class="eyebrow">Inteligencia de mercado · construcción industrializada como núcleo, sistemas operativos CUEVA para procesos como horizonte</div><h1 style="margin:6px 0 14px">Mercados y sectores</h1>
    <div class="kpis"><div class="kpi acc"><small>Expedientes en el Atlas 04</small><b>${exps.length}</b><em>${exps.filter(n => n.funnel >= 3).length} en etapa 3–5 (nov. 2026, vigencia por confirmar)</em></div><div class="kpi"><small>Centros y líneas industriales</small><b>${plantas}</b><em>corte PERTE, 50 provincias</em></div><div class="kpi"><small>Registros de actividad</small><b>${num(D.registros.length)}</b><em>RII y ANDECE</em></div><div class="kpi"><small>Locales DIRCE div. 16+23+25</small><b>${num(D.dirce.nacional.locales16 + D.dirce.nacional.locales23 + D.dirce.nacional.locales25)}</b><em>España, 1/1/2026 (INE)</em></div><div class="kpi acc2"><small>Sectores con financiación</small><b>${stats.filter(x => x.progs.length).length}</b><em>de ${sectors.length} sectores controlados</em></div></div>
    <div class="grid2" style="margin-top:14px;grid-template-columns:1.1fr 1fr;align-items:start">
      <div class="card"><h3>Mapa de atractivo</h3>${scatter(stats.map(x => ({ x: x.progs.length + x.nT * 0.15, y: x.fit * 100, r: 4 + Math.sqrt(x.parts.length + x.funnel * 3), color: x.s === st.sel ? '#ff8a3d' : '#19d3b5', hi: x.s === st.sel, label: `${sectorName(x.s)} · ${x.progs.length} programas · ${x.parts.length} socios · embudo ${x.funnel}`, id: x.s })), { w: 560, h: 330, xLabel: 'programas que lo financian', yLabel: 'cercanía semántica a CUEVA OS', fmtY: v => num(v) })}
        <p class="tiny mut">Tamaño = socios + 3 × suma de etapas de embudo de los expedientes del sector. Cercanía = coseno entre el perfil de CUEVA y el sector en el espacio semántico entrenado.</p></div>
      <div class="card"><h3>Índice de oportunidad por sector</h3><table class="t"><tr><th>Sector</th><th class="n">Índice</th><th class="n">Programas</th><th class="n">Socios</th><th class="n">Expedientes</th><th class="n">Proyectos</th></tr>${stats.map(x => `<tr class="click ${x.s === st.sel ? 'sel' : ''}" data-s="${x.s}"><td>${esc(sectorName(x.s))}</td><td class="n acc">${num(x.idx)}</td><td class="n">${x.progs.length}</td><td class="n">${x.parts.length}</td><td class="n">${x.exps.length}</td><td class="n">${x.proys.length}</td></tr>`).join('')}</table><p class="tiny mut">Índice = 30 % programas + 20 % socios + 20 % embudo + 15 % proyectos + 15 % cercanía, cada uno normalizado al máximo. Ponderación editorial.</p></div></div>
    <div class="card hi" style="margin-top:14px"><div class="row spread"><h2>${esc(sectorName(S.s))}</h2><span class="pill acc">índice ${num(S.idx)}</span></div>
      <div class="grid3" style="margin-top:10px;align-items:start">
        <div><h4>Financiación por ámbito</h4>${['UE', 'Internacional', 'Nacional', 'Regional'].map(a => `<div class="row small" style="margin:5px 0"><span style="width:100px;color:${AMBITO_COL[a]}">${a}</span><div class="bar grow"><i style="width:${S.amb[a] / Math.max(1, ...Object.values(S.amb)) * 100}%;background:${AMBITO_COL[a]}"></i></div><b class="mono" style="width:30px;text-align:right">${S.amb[a]}</b></div>`).join('')}<p class="tiny mut">+${S.nT} programas transversales aplicables.</p>
          ${S.progs.slice(0, 8).map(p => `<a href="#" data-g="${p.id}" class="small" style="display:block;padding:3px 0;border-bottom:1px solid var(--line)">${esc(p.nombre.slice(0, 60))}</a>`).join('')}</div>
        <div><h4>Socios y actores (${S.parts.length})</h4>${S.parts.sort((a, b) => (b.relacion || 0) - (a.relacion || 0) || (b.score || 0) - (a.score || 0)).slice(0, 12).map(p => `<a href="#" data-p="${esc(p.id)}" class="small" style="display:block;padding:3px 0;border-bottom:1px solid var(--line)">${esc(p.nombre.slice(0, 48))} <span class="tiny dim">${esc(p.tipo)}${p.relacion ? ' · etapa ' + p.relacion : ''}</span></a>`).join('')}</div>
        <div><h4>Expedientes y proyectos</h4>${S.exps.map(n => `<a href="#" data-p="a:${n.id}" class="small" style="display:block;padding:3px 0;border-bottom:1px solid var(--line)">${esc(n.name)} <span class="tiny dim">embudo ${n.funnel || '—'}/5</span></a>`).join('') || '<p class="small mut">Sin expedientes en el Atlas.</p>'}
          <div class="sep"></div>${S.proys.map(p => `<a href="#" data-pr="${p.id}" class="small" style="display:block;padding:3px 0">◆ ${esc(p.nombre)}</a>`).join('') || '<p class="small mut">Sin proyecto definido: oportunidad para diseñar uno.</p>'}</div></div></div>
    <div class="card" style="margin-top:14px"><h3>Embudo de expedientes (Atlas 04, mapa de oportunidades del 16/11/2026)</h3>
      ${[5, 4, 3, 2, 1].map(f => { const L = exps.filter(n => n.funnel === f); return `<div class="row" style="margin:6px 0;align-items:stretch"><span class="mono small" style="width:70px;padding-top:6px">Etapa ${f}</span><div style="width:${30 + f * 14}%;background:linear-gradient(90deg,rgba(25,211,181,${0.1 + f * 0.08}),rgba(25,211,181,.04));border-radius:8px;padding:6px 10px" class="row wrap">${L.map(n => `<a href="#" data-p="a:${n.id}" class="pill acc" style="background:var(--chip)">${esc(n.name)}</a>`).join('') || '<span class="tiny dim">—</span>'}</div></div>` }).join('')}
      <p class="tiny mut">Etapas registradas en noviembre de 2026; la vigencia actual es desconocida y los enlaces no acreditan contratos.</p></div>`
    page.querySelectorAll('[data-s]').forEach(el => el.onclick = () => { st.sel = el.dataset.s; render() })
    page.querySelectorAll('circle[data-id]').forEach(el => el.onclick = () => { st.sel = el.dataset.id; render() })
    page.querySelectorAll('[data-g]').forEach(el => el.onclick = e => { e.preventDefault(); openPrograma(el.dataset.g) })
    page.querySelectorAll('[data-p]').forEach(el => el.onclick = e => { e.preventDefault(); openPartner(el.dataset.p) })
    page.querySelectorAll('[data-pr]').forEach(el => el.onclick = e => { e.preventDefault(); openProyecto(el.dataset.pr) })
  }
  render()
  return () => { }
}
