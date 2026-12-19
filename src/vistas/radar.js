// Sala Radar: síntesis ejecutiva de ayudas, proyectos, socios y plazos.
import { h, esc, num, eur, store } from '../util.js'
import { abiertaAun, finDia, C, engine, AMBITO_COL, ambitoPill, cierre, intensidadTxt } from '../engine.js'
import { ICONS, SALAS } from '../ui.js'
import { openPrograma, openPartner, openProyecto } from '../fichas.js'
import { gantt } from '../charts.js'
import { cuevaMark } from '../marca.js'

export function mountRadar(stage) {
  const page = h('div', { class: 'page grid-bg' }); stage.append(page)
  const M = engine(), P = C.programas, now = new Date()
  const per = C.proyectos.map(pr => { const rows = M.ayudas(pr).rows.filter(r => !r.cribado.length); const pt = M.partnersFor({ profile: pr, capas: pr.capas, roles: pr.roles, territorio: pr.territorio }).filter(x => !['Registro RII', 'Directorio ANDECE'].includes(x.p.tipo)); return { pr, top: rows[0], n: rows.length, pt: pt[0] } })
  const open = P.filter(p => p.estado === 'Abierta').length, verif = P.filter(p => p.verificado).length
  const soon = P.filter(abiertaAun).sort((a, b) => a.fechas.cierre.localeCompare(b.fechas.cierre))
  // programas que aparecen en el top 5 de más proyectos (palancas transversales)
  const freq = new Map(); for (const pr of C.proyectos) for (const r of M.ayudas(pr).rows.filter(r => !r.cribado.length).slice(0, 5)) freq.set(r.p.id, (freq.get(r.p.id) || 0) + 1)
  const palancas = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
  const exp = C.atlas.nodes.filter(n => n.kind === 'Oportunidad' && n.funnel >= 3)
  const g = soon.filter(p => new Date(p.fechas.cierre) < new Date(now.getFullYear() + 1, 9, 31)).slice(0, 16).map(p => ({ label: p.nombre.slice(0, 34), start: p.fechas.apertura ? new Date(p.fechas.apertura) : now, end: finDia(p.fechas.cierre), color: AMBITO_COL[p.ambito], milestone: true }))
  page.innerHTML = `<div class="hero hero-radar"><div class="logo-bg" aria-hidden="true">${cuevaMark({ size: 230 })}</div><div style="position:relative;max-width:calc(100% - 270px)">
    <div class="eyebrow">EDRO / CUEVA · inteligencia de ayudas, mercado y alianzas · revisión 19/12/2026</div>
    <h1 style="margin-top:10px;max-width:980px">Qué financiación pedir, con quién y para qué proyecto de CUEVA</h1>
    <p class="mut" style="max-width:860px;margin-top:10px">Un motor neuronal entrenado en este equipo ordena ${P.length} programas europeos, internacionales, nacionales y regionales para CUEVA, sus marcas o un socio; un segundo motor criba ${num(C.partners.length)} entidades como posibles aliados; ambos se cruzan con las ${C.capacidades.lista.length} capacidades de CUEVA OS y los expedientes del Atlas 04.</p>
    <div class="row wrap" style="margin-top:16px"><a class="btn pri" href="#ayudas">Buscar ayudas</a><a class="btn" href="#proyectos">Proyectos</a><a class="btn" href="#partners">Partners</a><a class="btn" href="#seguimiento">Seguimiento</a><a class="btn" href="#laboratorio">Cómo aprende</a></div></div></div>
  <div class="kpis" style="margin:16px 0">
    ${['UE', 'Internacional', 'Nacional', 'Regional'].map(a => `<div class="kpi"><small>${a}</small><b style="color:${AMBITO_COL[a]}">${P.filter(p => p.ambito === a).length}</b><em>${P.filter(p => p.ambito === a && p.verificado).length} verificados</em></div>`).join('')}
    <div class="kpi acc"><small>Abiertas ahora</small><b>${open}</b><em>${soon.length} con cierre futuro conocido</em></div>
    <div class="kpi acc2"><small>Expedientes avanzados</small><b>${exp.length}</b><em>etapa 3–5 en el Atlas 04</em></div></div>
  <div class="grid2" style="grid-template-columns:1.35fr 1fr;align-items:start">
    <div class="card"><div class="row spread"><h3>Cada proyecto: mejor ayuda y mejor socio</h3><a href="#proyectos" class="small">Detalle →</a></div>
      <table class="t" style="margin-top:6px"><tr><th>Proyecto</th><th>Mejor programa</th><th>Mejor socio</th><th class="n">Elegibles</th></tr>
      ${per.map(x => `<tr><td><a href="#" data-pr="${x.pr.id}"><b class="small">${esc(x.pr.nombre)}</b></a><br><span class="tiny dim">${esc(x.pr.marca)}</span></td><td class="small">${x.top ? `${ambitoPill(x.top.p.ambito)} <a href="#" data-g="${x.top.p.id}">${esc(x.top.p.nombre.slice(0, 48))}</a>` : '—'}</td><td class="small">${x.pt ? `<a href="#" data-p="${esc(x.pt.p.id)}">${esc(x.pt.p.nombre.slice(0, 32))}</a>` : '—'}</td><td class="n">${x.n}</td></tr>`).join('')}</table></div>
    <div class="col">
      <div class="card"><h3>Palancas transversales</h3><p class="tiny mut">Programas que aparecen entre los cinco mejores de más proyectos.</p>${palancas.map(([id, n]) => { const p = C.programas.find(x => x.id === id); return `<div class="row spread small" style="padding:5px 0;border-bottom:1px solid var(--line)"><a href="#" data-g="${id}">${esc(p.nombre.slice(0, 54))}</a><span>${ambitoPill(p.ambito)} <b class="mono">${n}</b></span></div>` }).join('')}</div>
      <div class="card"><h3>Próximos cierres</h3>${soon.slice(0, 9).map(p => `<div class="row spread small" style="padding:4px 0;border-bottom:1px solid var(--line)"><a href="#" data-g="${p.id}">${esc(p.nombre.slice(0, 44))}</a><span class="tiny">${cierre(p)}</span></div>`).join('') || '<p class="small mut">Sin fechas de cierre registradas.</p>'}</div></div></div>
  ${g.length ? `<div class="card" style="margin-top:14px"><h3>Calendario de convocatorias con fecha</h3>${gantt(g, { w: 1200, from: new Date(now.getFullYear(), now.getMonth(), 1), to: new Date(now.getFullYear() + 1, 10, 30), today: now })}<p class="tiny mut">Barras desde la apertura (o hoy) hasta el cierre publicado. Color por ámbito. Comprobar siempre la convocatoria vigente.</p></div>` : ''}
  <h3 style="margin:22px 0 10px">Salas</h3><div class="grid4">${SALAS.slice(1).map(([id, n, sub]) => `<a class="sala" href="#${id}">${ICONS[id]}<b>${esc(n)}</b><p>${esc(sub)}</p></a>`).join('')}</div>
  <p class="tiny dim" style="margin-top:16px">Datos ${esc(C.meta.version)} · huella ${esc(C.meta.huella.slice(0, 16))}… · ${verif} de ${P.length} programas verificados en fuente oficial el 19/12/2026. Hipótesis de trabajo internas: no se ha contactado a terceros ni presentado solicitudes.</p>`
  page.querySelectorAll('[data-g]').forEach(el => el.onclick = e => { e.preventDefault(); openPrograma(el.dataset.g) })
  page.querySelectorAll('[data-p]').forEach(el => el.onclick = e => { e.preventDefault(); openPartner(el.dataset.p) })
  page.querySelectorAll('[data-pr]').forEach(el => el.onclick = e => { e.preventDefault(); openProyecto(el.dataset.pr) })
  return () => { }
}
