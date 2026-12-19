// Armazón: raíl de salas, buscador global, cajón de ficha, avisos y relojes de plazo.
import { D, $, esc, norm, h, num, eur, store, fichaById, localHref, CRIT, CRIT_MAX, ROLE_COLORS } from './util.js'

const I = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`
export const ICONS = {
  seguimiento: I('<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="11" rx="1.5"/><rect x="17" y="4" width="4" height="7" rx="1.5"/>'),
  radar: I('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12 19 5"/>'),
  panorama: I('<path d="M3 12h4l3-8 4 16 3-8h4"/>'),
  proyectos: I('<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4z"/><path d="M16.5 13v7M13 16.5h7"/>'),
  partners: I('<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20c0-3.3 2.7-6 6-6s6 2.7 6 6M12 20c0-3.3 1.8-6 4-6s6 2.7 6 6"/>'),
  capacidades: I('<path d="M12 2 2 7l10 5 10-5z"/><path d="m2 12 10 5 10-5M2 17l10 5 10-5"/>'),
  mercado: I('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  territorio: I('<path d="M12 2 3 7v10l9 5 9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>'),
  red: I('<circle cx="5" cy="6" r="2.2"/><circle cx="19" cy="5" r="2.2"/><circle cx="12" cy="13" r="2.6"/><circle cx="6" cy="19" r="2.2"/><circle cx="19" cy="18" r="2.2"/><path d="m7 7 3.5 4.5M17.3 6.5 13.8 11M8 18l2.3-3.2M17 17l-3-2.5"/>'),
  laboratorio: I('<path d="M9 3h6M10 3v6L4 19a2 2 0 0 0 2 3h12a2 2 0 0 0 2-3l-6-10V3"/><path d="M7 15h10"/>'),
  calculadora: I('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h2M12 11h2M16 11h0M8 15h2M12 15h2M8 18h6"/>'),
  atlas: I('<path d="M12 2 3 7v10l9 5 9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/>'),
  fabrica: I('<path d="M3 21V10l5 3V10l5 3V6l8 4v11z"/><path d="M7 17h2M12 17h2M17 17h2"/>'),
  modulo: I('<path d="M4 8 12 4l8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8M8 6l8 4"/>'),
  logistica: I('<path d="M3 17h11V6H3zM14 10h4l3 3v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>'),
  ayudas: I('<path d="M12 3v18M17 7.5C17 5.6 14.8 4.5 12 4.5S7 5.6 7 7.6c0 4.8 10 2.6 10 7.6 0 2-2.2 3.3-5 3.3s-5-1.2-5-3.2"/>'),
  cartera: I('<path d="M4 6h16M4 12h16M4 18h10"/><circle cx="19" cy="18" r="2"/>'),
  grafo: I('<circle cx="5" cy="6" r="2.2"/><circle cx="19" cy="5" r="2.2"/><circle cx="12" cy="13" r="2.6"/><circle cx="6" cy="19" r="2.2"/><circle cx="19" cy="18" r="2.2"/><path d="m7 7 3.5 4.5M17.3 6.5 13.8 11M8 18l2.3-3.2M17 17l-3-2.5"/>'),
  metodo: I('<path d="M4 4h12l4 4v12H4z"/><path d="M8 10h8M8 14h8M8 18h5"/>'),
  close: I('<path d="M6 6l12 12M18 6 6 18"/>'),
  ext: I('<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>'),
  file: I('<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6"/>')
}
export const SALAS = [
  ['radar', 'Radar', 'Resumen ejecutivo'],
  ['ayudas', 'Buscador de ayudas', 'Motor neuronal · UE, internacional, nacional, regional'],
  ['proyectos', 'Proyectos', 'Proyecto ↔ ayudas ↔ socios'],
  ['partners', 'Partners', 'Cribado, mapa semántico y consorcios'],
  ['seguimiento', 'Seguimiento', 'Pipeline de solicitudes'],
  ['capacidades', 'Capacidades', 'CUEVA OS · 218 capacidades'],
  ['mercado', 'Mercado', 'Sectores, atractivo y embudo'],
  ['territorio', 'Territorio 3D', 'Oportunidad por provincia'],
  ['red', 'Red', 'Interrelaciones y comunidades'],
  ['laboratorio', 'Laboratorio IA', 'Entrenamiento y métricas'],
  ['calculadora', 'Calculadora', 'PERTE L1 · L3 · IND 2027'],
  ['metodo', 'Método', 'Fuentes, límites y huellas']
]

export function buildRail(current) {
  const r = $('#rail'); r.innerHTML = ''
  SALAS.forEach(([id, name], i) => {
    if (i === 1 || i === 6 || i === 9) r.append(h('div', { class: 'sep' }))
    r.append(h('a', { href: '#' + id, class: id === current ? 'on' : '', 'aria-current': id === current ? 'page' : null, html: ICONS[id] + `<span>${esc(name)}</span>` }))
  })
  const s = SALAS.find(x => x[0] === current)
  $('#crumb').innerHTML = s ? `${esc(s[1])} <span>/ ${esc(s[2])}</span>` : ''
}

// ---------- Relojes (fechas oficiales del corte; la de PERTE es calculada) ----------
const NOW_REF = () => new Date()
const CLOCKS = [
  ['Cierre PERTE (calculado)', new Date('2027-02-16T23:59:59+01:00'), 'Dos meses desde el 17/12/2026 según arts. 30–31 Ley 39/2015. Hora final no verificada en sede.'],
  ['Apertura IND 2027', new Date('2027-01-18T10:00:00+01:00'), 'BOIB 159, resolución 12536, anexo 1.'],
  ['Cierre IND 2027', new Date('2027-02-18T23:59:00+01:00'), 'BOIB 159, resolución 12536, anexo 1.']
]
export function buildClocks() {
  const el = $('#clocks')
  const draw = () => {
    const now = NOW_REF()
    el.innerHTML = CLOCKS.map(([l, d, why]) => {
      const ms = d - now, days = Math.floor(ms / 864e5), hrs = Math.floor(ms % 864e5 / 36e5)
      const txt = ms <= 0 ? 'vencido' : `${days} d ${String(hrs).padStart(2, '0')} h`
      return `<div class="clock ${days < 35 && ms > 0 ? 'hot' : ''}" title="${esc(l + ' · ' + d.toLocaleString('es-ES') + '. ' + why)}"><b>${txt}</b><small>${esc(l)}</small></div>`
    }).join('')
  }
  draw(); setInterval(draw, 30000)
}

// ---------- Aviso ----------
let tt
export function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 2600) }

// ---------- Tooltip ----------
export function tip(html, ev) {
  const t = $('#tip')
  if (!html) { t.hidden = true; return }
  t.innerHTML = html; t.hidden = false
  const x = Math.min(ev.clientX + 14, innerWidth - t.offsetWidth - 8), y = Math.min(ev.clientY + 14, innerHeight - t.offsetHeight - 8)
  t.style.left = x + 'px'; t.style.top = y + 'px'
}

// ---------- Indicador circular ----------
export function gauge(score, max = 100, color) {
  if (score == null) return `<div class="gauge"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="none" style="stroke:var(--g10)" stroke-width="3"/></svg><span class="dim">—</span></div>`
  const c = 2 * Math.PI * 16, f = score / max, col = color || (score >= 85 ? '#19d3b5' : score >= 70 ? '#7fe0c9' : '#ff8a3d')
  return `<div class="gauge"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="none" style="stroke:var(--g10)" stroke-width="3"/><circle cx="20" cy="20" r="16" fill="none" stroke="${col}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${c * f} ${c}" transform="rotate(-90 20 20)"/></svg><span>${score}</span></div>`
}

// ---------- Cajón de ficha ----------
export function openFicha(id) {
  const f = fichaById.get(id); if (!f) return
  store.set({ ficha: id })
  const P = D.P[f.prov]
  const dr = $('#drawer')
  const nets = D.netos.filter(n => n.uid === f.id || n.uidsContexto?.includes(f.id)).sort((a, b) => b.cierre.localeCompare(a.cierre))
  const acc = D.cuentas.find(a => a.uids.includes(f.id))
  const kv = (k, v) => v ? `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>` : ''
  const juryHtml = f.jury ? `<div class="sep"></div><h4>Termómetro · ${f.score}/100</h4>` + f.jury.map((v, i) => `<div class="row small" style="margin:6px 0"><span style="width:170px" class="mut">${CRIT[i]}</span><div class="bar grow"><i style="width:${v / CRIT_MAX[i] * 100}%"></i></div><span class="mono" style="width:48px;text-align:right">${v}/${CRIT_MAX[i]}</span></div>`).join('') + (f.juryNota ? `<p class="small mut">${esc(f.juryNota)}</p>` : '') : `<div class="note info">Sin valoración en el termómetro de este corte. La calidad documental (${esc(f.calidad)}) se lee aparte.</div>`
  dr.innerHTML = `<div class="dh"><div class="row spread"><div class="eyebrow">${esc(f.rol)} · ${esc(P?.nombre || '')} · ${esc(f.origen)}</div><button class="btn ghost sm" data-x aria-label="Cerrar">${ICONS.close}</button></div>
  <h2 style="margin-top:6px">${esc(f.nombre)}</h2>
  <div class="row wrap" style="margin-top:8px"><span class="pill ${f.evid >= 3 ? 'acc' : f.evid === 2 ? 'ok' : 'warn'}">${esc(f.calidad)}</span>${f.linea && f.linea !== 'Sin asignar' ? `<span class="pill warn">Hipótesis ${esc(f.linea)}</span>` : ''}${f.pausa ? '<span class="pill bad">En pausa · cautela registral</span>' : ''}<span class="pill mut">${esc(f.segmento)}</span></div>
  <div class="row wrap" style="margin-top:10px"><a class="btn sm" href="#territorio" data-go="territorio">Ver en Territorio 3D</a><a class="btn sm" href="#partners" data-go="partners">Motor de partners</a></div></div>
  <div class="db">
  <dl class="kv">${kv('Municipio', f.municipio)}${kv('Planta / centro', f.planta)}${kv('Titular', f.titular)}${kv('Grupo', f.grupo)}${kv('Sede', f.sede)}${kv('Componente', f.componente)}${kv('Capacidad', f.capacidad)}${kv('Caso', f.caso)}${kv('Cliente', f.cliente)}${kv('Logística', f.logistica)}${kv('CNAE', f.cnae)}${kv('Polo', f.polo)}</dl>
  ${f.nota ? `<div class="note">${esc(f.nota)}</div>` : ''}
  ${juryHtml}
  <div class="sep"></div><h4>Hipótesis CUEVA · para revisión</h4>
  <dl class="kv">${kv('Ruta', f.ruta)}${kv('Cambio', f.cambio)}${kv('CUEVA', f.cueva)}${kv('Solicitante', f.solicitante)}${kv('Socios', f.socios)}${kv('Descarte', f.descarte)}</dl>
  <div class="note"><b>Documento que cambia la decisión:</b> ${esc(f.falta || '—')}</div>
  ${f.pruebas.length ? `<div class="sep"></div><h4>Contraste específico${f.contraste ? ' · ' + esc(f.contraste) : ''}</h4>` + f.pruebas.map(p => `<div class="src"><b>${esc(p.campo)}</b><p>${esc(p.valor)}</p><p class="mut"><i>Límite:</i> ${esc(p.limite)}</p></div>`).join('') : ''}
  ${nets.length || acc ? `<div class="sep"></div><h4>Cuentas vinculadas · no se suman por planta</h4>` : ''}
  ${nets.map(n => `<div class="row spread small" style="padding:4px 0;border-bottom:1px solid var(--line)"><span>${esc(n.entidad)} · <span class="mut">${esc(n.perimetro)} ${n.cierre.slice(0, 4)}</span>${n.excepcional ? ' <span class="pill warn">excepcional</span>' : ''}</span><span class="mono ${n.neto < 0 ? 'bad' : ''}">${eur(n.neto, 2)}</span></div>`).join('')}
  ${acc ? `<p class="small mut">INCN ${esc(acc.entidad)} (${esc(acc.ambito)}): ${acc.serie.map(s => s.anio + ': ' + (s.incn != null ? eur(s.incn) : '—')).join(' · ')}</p>` : ''}
  <div class="sep"></div><h4>Fuentes (${f.fuentes.length})</h4>
  ${f.fuentes.map(s => `<div class="src"><div class="row spread"><b>${esc(s.titulo || 'Fuente')}</b><span class="dim tiny">${esc(s.fecha || '')}</span></div><p class="mut">${esc(s.nota || '')}</p><div class="row wrap small">${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">Origen ↗</a>` : ''}${s.archivo ? `<a href="${esc(localHref(s.archivo))}" target="_blank">Copia local</a>` : ''}</div>${s.sha256 ? `<div class="h">sha256 ${esc(s.sha256)}</div>` : ''}</div>`).join('')}
  <p class="tiny dim" style="margin-top:14px">Las propuestas comerciales son hipótesis de EDRO / CUEVA. No se ha contactado a terceros ni se presume contrato, solicitud o concesión.</p></div>`
  dr.classList.add('open'); dr.setAttribute('aria-hidden', 'false')
  dr.querySelector('[data-x]').onclick = closeDrawer
  dr.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', () => setTimeout(closeDrawer, 50)))
}
export function closeDrawer() { const dr = $('#drawer'); dr.classList.remove('open'); dr.setAttribute('aria-hidden', 'true') }

// ---------- Buscador global (Ctrl K) ----------
let index
function buildIndex() {
  index = []
  const CU = window.CUEVA
  for (const p of CU.programas) index.push({ ty: 'Ayuda · ' + p.ambito, t: p.nombre, s: [p.organismo, p.territorio, p.instrumento, p.estado].filter(Boolean).join(' · '), w: norm([p.nombre, p.organismo, p.territorio, p.descripcion, (p.temas || []).join(' '), (p.sectores || []).join(' ')].join(' ')), go: () => import('./fichas.js').then(m => m.openPrograma(p.id)), rank: 4 })
  for (const p of CU.proyectos) index.push({ ty: 'Proyecto', t: p.nombre, s: p.marca + ' · ' + p.titular, w: norm(p.nombre + ' ' + p.marca + ' ' + p.texto), go: () => import('./fichas.js').then(m => m.openProyecto(p.id)), rank: 5 })
  for (const p of CU.partners) if (!['Registro RII', 'Directorio ANDECE'].includes(p.tipo)) index.push({ ty: p.tipo, t: p.nombre, s: [p.territorio || p.pais, p.municipio, p.origen].filter(Boolean).join(' · '), w: norm([p.nombre, p.tipo, p.territorio, p.municipio, p.texto].join(' ')), go: () => import('./fichas.js').then(m => m.openPartner(p.id)), rank: 3 })
  for (const c of CU.capacidades.lista) index.push({ ty: 'Capacidad', t: c.title, s: c.layer + ' · ' + c.state, w: norm(c.title + ' ' + c.desc + ' ' + c.id), go: () => { Object.assign(store.state.caps ||= {}, { sel: c.id, layer: '', group: '', state: '', ev: '', pri: '', q: '' }); if (location.hash === '#capacidades') dispatchEvent(new CustomEvent('cueva-refresh')); else location.hash = 'capacidades' }, rank: 2 })
  for (const p of Object.values(D.P)) index.push({ ty: 'Provincia', t: p.nombre, s: p.ca, w: norm(p.nombre + ' ' + p.ca + ' ' + p.id), go: () => { location.hash = 'territorio'; setTimeout(() => store.set({ prov: p.id }), 60) }, rank: 1 })
  for (const r of D.reglas || []) index.push({ ty: 'Regla ' + r.linea, t: r.tema, s: r.detalle, w: norm(r.tema + ' ' + r.detalle + ' ' + r.linea), go: () => { location.hash = 'calculadora' }, rank: 1 })
  for (const p of CU.partners) if (['Registro RII', 'Directorio ANDECE'].includes(p.tipo)) index.push({ ty: p.tipo, t: p.nombre, s: [p.territorio, p.municipio].filter(Boolean).join(' · '), w: norm([p.nombre, p.municipio, p.texto, p.territorio].join(' ')), go: () => import('./fichas.js').then(m => m.openPartner(p.id)), rank: 0 })
  for (const [id, name, sub] of SALAS) index.push({ ty: 'Sala', t: name, s: sub, w: norm(name + ' ' + sub), go: () => { location.hash = id }, rank: 6 })
}
export function openPalette() {
  if (!index) buildIndex()
  const pal = $('#palette'); pal.hidden = false
  pal.innerHTML = `<div class="box" role="dialog" aria-label="Buscar"><input type="search" placeholder="Empresa, municipio, CNAE, norma, fuente, sala…" aria-label="Buscar"><div class="res"></div></div>`
  const inp = pal.querySelector('input'), res = pal.querySelector('.res')
  let items = [], on = 0
  const render = () => {
    const toks = norm(inp.value).trim().split(/\s+/).filter(Boolean)
    items = (toks.length ? index.filter(x => toks.every(t => x.w.includes(t))) : index.filter(x => x.rank >= 5)).sort((a, b) => b.rank - a.rank).slice(0, 60)
    on = 0
    res.innerHTML = items.length ? items.map((x, i) => `<div class="it ${i === on ? 'on' : ''}" data-i="${i}"><span class="ty">${esc(x.ty)}</span><div><b>${esc(x.t)}</b><small>${esc(String(x.s || '').slice(0, 150))}</small></div></div>`).join('') : '<p class="mut" style="padding:14px">Sin resultados en el corte. La ausencia de una ficha no demuestra ausencia de industria.</p>'
  }
  const go = i => { const x = items[i]; if (!x) return; closePalette(); x.go() }
  inp.oninput = render
  inp.onkeydown = e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); on = (on + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; res.querySelectorAll('.it').forEach((el, i) => el.classList.toggle('on', i === on)); res.querySelector('.it.on')?.scrollIntoView({ block: 'nearest' }) }
    if (e.key === 'Enter') go(on)
  }
  res.onclick = e => { const it = e.target.closest('.it'); if (it) go(+it.dataset.i) }
  pal.onclick = e => { if (e.target === pal) closePalette() }
  render(); inp.focus()
}
export function closePalette() { $('#palette').hidden = true }
export function bindGlobalKeys() {
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette() }
    if (e.key === 'Escape') { if (!$('#palette').hidden) closePalette(); else closeDrawer() }
  })
  $('#searchBtn').onclick = openPalette
}

// Lista compacta de fichas reutilizable
export function fichaRow(f, sel) {
  return `<div class="fi ${sel ? 'sel' : ''}" data-id="${esc(f.id)}">${gauge(f.score)}<div><b>${esc(f.nombre)}</b><small><span class="dot" style="background:${ROLE_COLORS[f.rol] || '#888'}"></span> ${esc(D.P[f.prov]?.nombre || '')} · ${esc(f.rol)}</small><small>${esc(f.componente || '')}</small></div><span class="tiny dim">${esc(f.calidad)}</span></div>`
}
export { num }
