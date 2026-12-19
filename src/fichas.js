// Fichas detalladas (cajón lateral) de programa, partner y proyecto.
import { $, esc, num, eur, store, localHref } from './util.js'
import { ICONS, openFicha, closeDrawer } from './ui.js'
import { C, PROG, PART, PROY, engine, ambitoPill, estadoPill, cierre, intensidadTxt, sectorName, temaName, TIPO_COL, CAPA_CORTA, AMBITO_COL } from './engine.js'
import { radar } from './charts.js'
import { rolesOf } from './ia/partners.js'
import * as SEG from './seguimiento.js'
import { dossierPrograma, dossierProyecto } from './dossier.js'
import { toast } from './ui.js'
export const CMP = store.state.cmp ||= []
export function toggleCmp(id) { const i = CMP.indexOf(id); if (i >= 0) CMP.splice(i, 1); else { if (CMP.length >= 4) { toast('Máximo cuatro programas en el comparador'); return false } CMP.push(id) } window.dispatchEvent(new CustomEvent('cueva-cmp')); return true }

function open(html, after) {
  const dr = $('#drawer'); dr.innerHTML = html; dr.classList.add('open'); dr.setAttribute('aria-hidden', 'false'); dr.querySelector('.db').scrollTop = 0
  dr.querySelector('[data-x]').onclick = closeDrawer
  dr.querySelectorAll('[data-prog]').forEach(a => a.onclick = e => { e.preventDefault(); openPrograma(a.dataset.prog) })
  dr.querySelectorAll('[data-part]').forEach(a => a.onclick = e => { e.preventDefault(); openPartner(a.dataset.part) })
  dr.querySelectorAll('[data-proy]').forEach(a => a.onclick = e => { e.preventDefault(); openProyecto(a.dataset.proy) })
  dr.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', () => setTimeout(closeDrawer, 40)))
  after?.(dr)
}
const head = (eyebrow, title, pills = '', actions = '') => `<div class="dh"><div class="row spread"><div class="eyebrow">${eyebrow}</div><button class="btn ghost sm" data-x aria-label="Cerrar">${ICONS.close}</button></div><h2 style="margin-top:6px">${esc(title)}</h2><div class="row wrap" style="margin-top:8px">${pills}</div>${actions ? `<div class="row wrap" style="margin-top:10px">${actions}</div>` : ''}</div>`
const kv = (k, v) => v ? `<dt>${esc(k)}</dt><dd>${v}</dd>` : ''

export function openPrograma(id) {
  const p = PROG.get(id); if (!p) return
  const M = engine()
  // proyectos donde este programa queda mejor situado
  const proy = C.proyectos.map(pr => { const r = M.ayudas(pr).rows; const i = r.findIndex(x => x.p.id === id); return { pr, i, ok: !r[i].cribado.length, pct: r[i].pct } }).filter(x => x.ok).sort((a, b) => a.i - b.i).slice(0, 5)
  open(head(`${esc(p.organismo || '')} · ${esc(p.territorio)}`, p.nombre, `${ambitoPill(p.ambito)} ${estadoPill(p.estado)} <span class="pill mut">${esc(p.instrumento)}</span> ${p.verificado ? '<span class="pill ok">Verificado en fuente oficial</span>' : '<span class="pill warn">Pendiente de verificar</span>'} ${p.consorcio === 'Obligatorio' ? '<span class="pill warn">Consorcio obligatorio</span>' : ''}`,
    `${p.url ? `<a class="btn sm pri" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">Web oficial ↗</a>` : ''}<button class="btn sm" id="dseg">${SEG.get(p.id) ? '✓ En seguimiento' : 'Seguir'}</button><button class="btn sm" id="dcmp">${CMP.includes(p.id) ? '✓ En comparador' : 'Comparar'}</button><button class="btn sm" id="ddos">Dossier PDF</button>${p.calc ? `<a class="btn sm" href="#calculadora" data-go data-calc="${p.calc}">Calculadora ${p.calc}</a>` : ''}`) +
    `<div class="db"><p>${esc(p.descripcion || '')}</p>
    <dl class="kv">${kv('Intensidad / importe', esc(intensidadTxt(p)))}${kv('Presupuesto', esc(p.presupuesto || ''))}${kv('Cierre', cierre(p))}${kv('Calendario', esc(p.fechas?.texto || ''))}${kv('Beneficiarios', esc((p.beneficiarios || []).join(', ')))}${kv('Consorcio', esc(p.consorcio + (p.consorcioDetalle ? ' · ' + p.consorcioDetalle : '')))}${kv('TRL', p.trl ? p.trl.join('–') : '')}${kv('Sectores', esc((p.sectores || []).map(sectorName).join(', ')))}${kv('Temas', esc((p.temas || []).map(temaName).join(', ')))}</dl>
    ${(p.requisitos || []).length ? `<h4>Requisitos clave</h4><ul class="small" style="padding-left:18px">${p.requisitos.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
    ${p.encajeCueva ? `<div class="note info"><b>Hipótesis de encaje CUEVA:</b> ${esc(p.encajeCueva)}</div>` : ''}
    ${p.cautelas ? `<div class="note"><b>Cautelas:</b> ${esc(p.cautelas)}</div>` : ''}
    ${proy.length ? `<div class="sep"></div><h4>Proyectos CUEVA donde mejor encaja</h4>${proy.map(x => `<div class="row spread small" style="padding:4px 0;border-bottom:1px solid var(--line)"><a href="#" data-proy="${x.pr.id}">${esc(x.pr.nombre)}</a><span class="mono">#${x.i + 1}</span></div>`).join('')}` : ''}
    <div class="sep"></div><h4>Fuentes consultadas (${(p.fuentes || []).length})</h4>
    ${(p.fuentes || []).map(s => `<div class="src"><div class="row spread"><b>${esc(s.titulo || 'Fuente')}</b><span class="tiny dim">${esc(s.consultado || '')}</span></div><p class="mut">${esc(s.dato || '')}</p>${s.url ? `<a class="small" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.url.slice(0, 90))} ↗</a>` : ''}</div>`).join('') || '<p class="small mut">Sin fuentes registradas.</p>'}
    <p class="tiny dim" style="margin-top:12px">Ficha del catálogo ${esc(p.catalogo)} · revisión 19/12/2026. Las bases y la convocatoria vigente prevalecen sobre este resumen.</p></div>`,
    dr => {
      dr.querySelector('#dseg').onclick = e => { SEG.toggle(p.id); e.target.textContent = SEG.get(p.id) ? '✓ En seguimiento' : 'Seguir'; toast(SEG.get(p.id) ? 'Añadida al seguimiento' : 'Quitada del seguimiento') }
      dr.querySelector('#dcmp').onclick = e => { if (toggleCmp(p.id)) e.target.textContent = CMP.includes(p.id) ? '✓ En comparador' : 'Comparar' }
      dr.querySelector('#ddos').onclick = () => dossierPrograma(p.id)
      dr.querySelector('[data-calc]')?.addEventListener('click', e => { store.state.calc = e.currentTarget.dataset.calc; if (location.hash === '#calculadora') setTimeout(() => dispatchEvent(new CustomEvent('cueva-refresh')), 60) })
    })
}

export function openComparador() {
  const L = CMP.map(id => PROG.get(id)).filter(Boolean)
  if (L.length < 2) { toast('Añade al menos dos programas al comparador'); return }
  const fila = (k, f) => `<tr><th style="position:static">${esc(k)}</th>${L.map(p => `<td class="small">${f(p)}</td>`).join('')}</tr>`
  open(head('Comparador', `${L.length} programas`, '', '<button class="btn sm" id="cclr">Vaciar comparador</button>') + `<div class="db"><div class="scrollx"><table class="t cmp">
    ${fila('Programa', p => `<a href="#" data-prog="${esc(p.id)}"><b>${esc(p.nombre)}</b></a>`)}${fila('Ámbito', p => ambitoPill(p.ambito) + ' ' + esc(p.territorio))}${fila('Organismo', p => esc(p.organismo || ''))}${fila('Instrumento', p => esc(p.instrumento))}
    ${fila('Intensidad e importe', p => esc(intensidadTxt(p)))}${fila('Cierre', p => cierre(p))}${fila('Estado', p => estadoPill(p.estado) + (p.verificado ? ' <span class="pill ok">✓</span>' : ''))}
    ${fila('Beneficiarios', p => esc((p.beneficiarios || []).join(', ')))}${fila('Consorcio', p => esc(p.consorcio + (p.consorcioDetalle ? ' · ' + p.consorcioDetalle : '')))}${fila('TRL', p => p.trl ? p.trl.join('–') : '—')}
    ${fila('Sectores', p => esc((p.sectores || []).map(sectorName).join(', ')))}${fila('Temas', p => esc((p.temas || []).map(temaName).join(', ')))}${fila('Requisitos', p => (p.requisitos || []).slice(0, 5).map(r => '· ' + esc(r)).join('<br>'))}${fila('Cautelas', p => esc(p.cautelas || '—'))}
  </table></div></div>`, dr => dr.querySelector('#cclr').onclick = () => { CMP.length = 0; window.dispatchEvent(new CustomEvent('cueva-cmp')); closeDrawer() })
}

export function openPartner(id) {
  const p = PART.get(id); if (!p) return
  const M = engine(); M.preparePartners()
  const lay = M.ptLay.get(id), roles = rolesOf(p)
  const lev = ['Registro RII', 'Directorio ANDECE'].includes(p.tipo) ? [] : M.leverage(p, 8)
  const atl = p.atlas ? C.atlas.edges.filter(e => e.a === p.atlas || e.b === p.atlas).slice(0, 12) : []
  const node = id => C.atlas.nodes.find(n => n.id === id)
  open(head(`${esc(p.tipo)} · ${esc(p.territorio || p.pais || '')} · ${esc(p.origen)}`, p.nombre, `<span class="pill" style="color:${TIPO_COL[p.tipo] || '#ccc'}">${esc(p.tipo)}</span>${p.relacion ? `<span class="pill acc2">Relación existente · etapa ${p.relacion}/5</span>` : ''}${p.score != null ? `<span class="pill acc">Termómetro ${p.score}</span>` : ''}${p.pausa ? '<span class="pill bad">En pausa</span>' : ''}${p.verificado === false ? '<span class="pill warn">Por verificar</span>' : ''}`,
    `${p.url ? `<a class="btn sm" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">Web / fuente ↗</a>` : ''}${p.ficha ? `<button class="btn sm" id="pfx">Ficha PERTE completa</button>` : ''}`) +
    `<div class="db"><p>${esc(p.texto || '')}</p>
    <dl class="kv">${kv('Municipio', esc(p.municipio || ''))}${kv('Roles posibles', esc(roles.join(' · ')))}${kv('Calidad', esc(p.calidad || ['Indicio', 'En contraste', 'Documentada', 'Ampliada'][p.evid ?? 0]))}${kv('Capacidades', esc((p.capacidades || []).join(', ')))}</dl>
    ${p.cautelas ? `<div class="note">${esc(p.cautelas)}</div>` : ''}
    <h4>Encaje con las capas de CUEVA OS</h4><div style="max-width:340px;margin:auto">${radar([{ name: p.nombre, color: '#19d3b5', vals: lay }], CAPA_CORTA, CAPA_CORTA.map(() => 1), { size: 320 })}</div>
    <p class="tiny mut">Similitud semántica entre el texto del partner y cada capa (motor y capacidades del Control Plane v0.4.1), normalizada al percentil 95.</p>
    ${lev.length ? `<div class="sep"></div><h4>Palanca de ayudas como solicitante</h4>${lev.map(r => `<div class="row spread small" style="padding:4px 0;border-bottom:1px solid var(--line)"><a href="#" data-prog="${r.p.id}">${esc(r.p.nombre.slice(0, 70))}</a><span>${ambitoPill(r.p.ambito)} <span class="mono">${r.pct}</span></span></div>`).join('')}<p class="tiny mut">Programas sin reglas de exclusión para este tipo de entidad y territorio, ordenados por el modelo. Comprobar tamaño, actividad y vinculadas.</p>` : ''}
    ${atl.length ? `<div class="sep"></div><h4>Relaciones en el Atlas 04</h4>${atl.map(e => { const o = node(e.a === p.atlas ? e.b : e.a); return `<div class="small" style="padding:3px 0;border-bottom:1px solid var(--line)">${e.a === p.atlas ? '→' : '←'} ${esc(e.verb || e.rel)} <b>${esc(o?.name || '')}</b> <span class="tiny dim">${esc(C.atlas.grados[e.grade]?.[0] || '')}</span></div>` }).join('')}` : ''}
    <p class="tiny dim" style="margin-top:12px">Propuesta de alianza para revisión interna. No se ha contactado con la entidad ni se presume acuerdo.</p></div>`,
    dr => dr.querySelector('#pfx')?.addEventListener('click', () => openFicha(p.ficha)))
}

export function openProyecto(id) {
  const pr = PROY.get(id); if (!pr) return
  const M = engine(), rows = M.ayudas(pr).rows.filter(r => !r.cribado.length).slice(0, 8)
  const pts = M.partnersFor({ profile: pr, capas: pr.capas, roles: pr.roles, territorio: pr.territorio }).filter(x => !['Registro RII', 'Directorio ANDECE'].includes(x.p.tipo)).slice(0, 8)
  open(head(`${esc(pr.marca)} · ${esc(pr.territorio || 'territorio por definir')}`, pr.nombre, `<span class="pill acc">${esc(pr.tipo)}</span><span class="pill mut">TRL ${pr.trl}</span><span class="pill mut">${eur(pr.presupuesto)} (hipótesis)</span>${pr.consorcio ? '<span class="pill warn">Con consorcio</span>' : ''}`, `<a class="btn sm pri" href="#proyectos" data-go id="dgo">Abrir en Proyectos</a><button class="btn sm" id="dpd">Dossier PDF</button>`) +
    `<div class="db"><p>${esc(pr.texto)}</p><dl class="kv">${kv('Titular sugerido', esc(pr.titular))}${kv('Capas CUEVA', esc(pr.capas.map(i => CAPA_CORTA[i]).join(' · ')))}${kv('Roles a cubrir', esc(pr.roles.join(' · ')))}${kv('Anclaje Atlas 04', esc(pr.atlas.join(', ')))}</dl>
    <div class="sep"></div><h4>Ayudas mejor situadas</h4>${rows.map(r => `<div class="row spread small" style="padding:4px 0;border-bottom:1px solid var(--line)"><a href="#" data-prog="${r.p.id}">${esc(r.p.nombre.slice(0, 64))}</a><span>${ambitoPill(r.p.ambito)} <span class="mono">${r.pct}</span></span></div>`).join('')}
    <div class="sep"></div><h4>Partners candidatos</h4>${pts.map(x => `<div class="row spread small" style="padding:4px 0;border-bottom:1px solid var(--line)"><a href="#" data-part="${esc(x.p.id)}">${esc(x.p.nombre.slice(0, 52))}</a><span class="tiny mut">${esc(x.p.tipo)} · <b class="mono">${Math.round(x.s * 100)}</b></span></div>`).join('')}
    <p class="tiny dim" style="margin-top:12px">Presupuesto, TRL y titular son hipótesis de trabajo para orientar la búsqueda.</p></div>`, dr => { dr.querySelector('#dpd').onclick = () => dossierProyecto(pr.id); dr.querySelector('#dgo').addEventListener('click', () => { (store.state.proy ||= {}).sel = pr.id; if (location.hash === '#proyectos') setTimeout(() => dispatchEvent(new CustomEvent('cueva-refresh')), 60) }) })
}
