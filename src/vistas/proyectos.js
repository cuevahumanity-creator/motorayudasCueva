// Sala Proyectos CUEVA: cada proyecto ↔ ayudas ↔ partners ↔ capacidades ↔ Atlas 04.
import { h, esc, num, eur, store } from '../util.js'
import { C, engine, ambitoPill, cierre, intensidadTxt, CAPA_CORTA, TIPO_COL, AMBITO_COL, sectorName } from '../engine.js'
import { openPrograma, openPartner } from '../fichas.js'
import { dossierProyecto } from '../dossier.js'

export function mountProyectos(stage) {
  const page = h('div', { class: 'page grid-bg' }); stage.append(page)
  const M = engine(), st = store.state.proy ||= { sel: 'p-dpp-construccion' }
  // matriz proyecto × ámbito (mejor puntuación de programas sin cribado)
  const best = new Map(C.proyectos.map(pr => { const rows = M.ayudas(pr).rows.filter(r => !r.cribado.length); return [pr.id, { rows, amb: Object.fromEntries(['UE', 'Internacional', 'Nacional', 'Regional'].map(a => [a, rows.filter(r => r.p.ambito === a)])) }] }))
  const caps = C.capacidades.lista

  function render() {
    const pr = C.proyectos.find(p => p.id === st.sel), B = best.get(pr.id)
    const pts = M.partnersFor({ profile: pr, capas: pr.capas, roles: pr.roles, territorio: pr.territorio }).filter(x => !['Registro RII', 'Directorio ANDECE'].includes(x.p.tipo)).slice(0, 10)
    const layerCaps = pr.capas.map(i => { const id = C.capacidades.capas[i].id, L = caps.filter(c => c.layer === id); return { i, n: L.length, op: L.filter(c => ['OPERATIVA', 'PILOTO'].includes(c.state)).length, ver: L.filter(c => c.evidence === 'VERIFIED').length, p0: L.filter(c => c.priority.startsWith('P0')).length } })
    const nodes = pr.atlas.map(id => C.atlas.nodes.find(n => n.id === id)).filter(Boolean)
    const top = B.rows[0], intens = top?.p.intensidad?.max
    page.innerHTML = `<div class="eyebrow">Proyectos que CUEVA o sus marcas pueden impulsar · ${C.proyectos.length} hipótesis ancladas en el Atlas 04</div>
    <h1 style="margin:6px 0 14px">Proyectos, ayudas y socios</h1>
    <div class="card" style="padding:10px"><div class="scrollx"><table class="t"><tr><th>Proyecto</th><th>Marca</th><th class="n">TRL</th><th class="n">Hipótesis €</th>${['UE', 'Internacional', 'Nacional', 'Regional'].map(a => `<th class="n" style="color:${AMBITO_COL[a]}">${a}</th>`).join('')}<th class="n">Elegibles</th></tr>
      ${C.proyectos.map(p => { const b = best.get(p.id); return `<tr class="click ${p.id === st.sel ? 'sel' : ''}" data-s="${p.id}"><td><b>${esc(p.nombre)}</b></td><td class="small mut">${esc(p.marca)}</td><td class="n">${p.trl}</td><td class="n">${eur(p.presupuesto)}</td>${['UE', 'Internacional', 'Nacional', 'Regional'].map(a => { const n = b.amb[a].length, top3 = b.amb[a].slice(0, 3).filter(r => r.pct >= 60).length; return `<td class="n"><span style="display:inline-block;min-width:34px;padding:2px 6px;border-radius:6px;background:${AMBITO_COL[a]}${['10', '30', '55', '90'][top3]}">${n}</span></td>` }).join('')}<td class="n acc">${b.rows.length}</td></tr>` }).join('')}</table></div>
      <p class="tiny mut">Celdas: programas elegibles tras el cribado por ámbito; la intensidad del color indica cuántos de los tres mejores superan 60 puntos.</p></div>

    <div class="card hi" style="margin-top:14px"><div class="row spread"><div><div class="eyebrow">${esc(pr.marca)} · ${esc(pr.titular)}</div><h2 style="margin-top:4px">${esc(pr.nombre)}</h2></div><div class="row"><button class="btn sm pri" id="pdos">Dossier PDF</button><span class="pill acc">${esc(pr.tipo)}</span><span class="pill mut">${esc(pr.territorio || 'territorio abierto')}</span><span class="pill mut">TRL ${pr.trl}</span>${pr.consorcio ? '<span class="pill warn">consorcio</span>' : ''}</div></div>
      <p class="mut">${esc(pr.texto)}</p>
      <div class="kpis" style="margin-top:8px"><div class="kpi acc"><small>Programas elegibles</small><b>${B.rows.length}</b><em>de ${C.programas.length} tras el cribado</em></div><div class="kpi"><small>Mejor programa</small><b style="font-size:15px">${esc(top?.p.nombre.slice(0, 46) || '—')}</b><em>${top ? esc(top.p.ambito + ' · ' + intensidadTxt(top.p)) : ''}</em></div><div class="kpi acc2"><small>Techo orientativo</small><b>${intens ? eur(pr.presupuesto * intens / 100) : '—'}</b><em>${intens ? `hipótesis ${eur(pr.presupuesto)} × ${intens} % máx. publicado` : 'intensidad no publicada en la ficha'}</em></div><div class="kpi"><small>Sectores</small><b style="font-size:14px">${esc(pr.sectores.map(sectorName).join(' · '))}</b></div></div></div>

    <div class="grid3" style="margin-top:14px;align-items:start">
      <div class="card"><h3>Ayudas mejor situadas</h3>${B.rows.slice(0, 12).map((r, i) => `<div class="row" style="padding:7px 0;border-bottom:1px solid var(--line);gap:10px"><span class="mono acc" style="width:30px">${r.pct}</span><div class="grow"><a href="#" data-g="${r.p.id}"><b class="small">${esc(r.p.nombre)}</b></a><div class="tiny mut">${ambitoPill(r.p.ambito)} ${esc(r.p.instrumento)} · ${esc(intensidadTxt(r.p))} · ${cierre(r.p)}</div></div></div>`).join('')}<a class="btn sm" style="margin-top:8px" href="#ayudas" id="pgo">Abrir en el buscador</a></div>
      <div class="card"><h3>Socios candidatos</h3>${pts.map(x => `<div class="row" style="padding:7px 0;border-bottom:1px solid var(--line);gap:10px"><span class="mono acc" style="width:30px">${Math.round(x.s * 100)}</span><div class="grow"><a href="#" data-p="${esc(x.p.id)}"><b class="small">${esc(x.p.nombre)}</b></a><div class="tiny mut"><span class="dot" style="background:${TIPO_COL[x.p.tipo] || '#888'}"></span> ${esc(x.p.tipo)} · ${esc(x.p.territorio || x.p.pais || '')} · ${esc(x.roles.filter(r => pr.roles.includes(r)).join(', ') || x.roles[0])}</div></div></div>`).join('')}<a class="btn sm" style="margin-top:8px" href="#partners" id="ppgo">Construir consorcio</a></div>
      <div class="card"><h3>Capacidades CUEVA implicadas</h3>${layerCaps.map(l => `<div style="padding:7px 0;border-bottom:1px solid var(--line)"><div class="row spread small"><b>${CAPA_CORTA[l.i]}</b><span class="tiny mut">${l.n} capacidades · ${l.p0} P0</span></div><div class="stack" style="margin-top:5px"><i style="width:${l.ver / l.n * 100}%;background:#3ddc84" title="Evidencia verificada"></i><i style="width:${(l.op - Math.min(l.op, l.ver)) / l.n * 100}%;background:#19d3b5" title="Operativa o piloto"></i></div><div class="tiny dim">${l.ver} con evidencia verificada · ${l.op} operativas o en piloto</div></div>`).join('')}
        <h4 style="margin-top:12px">Anclaje en el Atlas 04</h4>${nodes.map(n => `<div class="small" style="padding:3px 0"><b>${esc(n.name)}</b> <span class="tiny dim">${esc(n.kind)} · ${esc(n.stage || '')}${n.funnel ? ' · embudo ' + n.funnel + '/5' : ''}</span></div>`).join('')}
        <p class="tiny mut" style="margin-top:8px">Presupuesto, TRL y titular son hipótesis de trabajo; el techo orientativo no es un cálculo de ayuda.</p></div></div>`
    page.querySelectorAll('[data-s]').forEach(el => el.onclick = () => { st.sel = el.dataset.s; render() })
    page.querySelectorAll('[data-g]').forEach(el => el.onclick = e => { e.preventDefault(); openPrograma(el.dataset.g) })
    page.querySelectorAll('[data-p]').forEach(el => el.onclick = e => { e.preventDefault(); openPartner(el.dataset.p) })
    page.querySelector('#pdos').onclick = () => dossierProyecto(pr.id)
    page.querySelector('#pgo').onclick = () => { store.state.busq = { perfil: pr.id, custom: null, q: '', amb: new Set(['UE', 'Internacional', 'Nacional', 'Regional']), ccaa: '', instr: '', estado: '', sector: '', tema: '', ocultar: true, verif: false, modelo: 'mlp', open: null, n: 40 } }
    page.querySelector('#ppgo').onclick = () => { const s = store.state.part ||= {}; Object.assign(s, { proy: pr.id, roles: null, terr: null, slots: null, tab: 'consorcio', q: '', tipo: '' }); s.orig ||= new Set(['Corte PERTE', 'Atlas 04', 'Ecosistema']); s.w ||= { sem: 30, capa: 20, rol: 15, terr: 10, evid: 10, rel: 10, red: 5 }; s.n ||= 40 }
  }
  render()
  return () => { }
}
