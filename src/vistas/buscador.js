// Sala Buscador de ayudas: consulta libre + perfil, facetas, cribado, explicación y retroalimentación.
import { h, esc, num, eur, store, download, csv, debounce } from '../util.js'
import { abiertaAun, C, engine, PERFILES, ambitoPill, estadoPill, cierre, intensidadTxt, sectorName, temaName, explainHtml, AMBITO_COL, SECTORES, TEMAS } from '../engine.js'
import { FEATURES } from '../ia/ranker.js'
import { CONCEPTOS, CCAA } from '../ia/texto.js'
import { openPrograma, CMP, toggleCmp, openComparador } from '../fichas.js'
import * as SEG from '../seguimiento.js'
import { toast } from '../ui.js'
import { hbars } from '../charts.js'

export const FEEDBACK = store.state.feedback ||= {}
export function mountBuscador(stage) {
  const page = h('div', { class: 'page grid-bg' }); stage.append(page)
  const st = store.state.busq ||= { q: '', perfil: 'cueva', custom: null, amb: new Set(['UE', 'Internacional', 'Nacional', 'Regional']), ccaa: '', instr: '', estado: '', sector: '', tema: '', ocultar: true, verif: false, modelo: 'mlp', open: null, n: 40 }
  const M = engine()
  const perfilBase = () => st.perfil.startsWith('p-') ? C.proyectos.find(p => p.id === st.perfil) : PERFILES.find(p => p.id === st.perfil)
  const profile = () => { const b = { ...perfilBase(), ...(st.custom || {}) }; if (st.q.trim()) b.texto = st.q + '. ' + (st.q.length < 60 ? b.texto : ''); return b }

  function results() {
    const pr = profile(), { q, rows } = M.ayudas(pr, { model: st.modelo })
    const vis = rows.filter(r => st.amb.has(r.p.ambito) && (!st.ccaa || r.p.territorio === st.ccaa || r.p.ambito !== 'Regional') && (!st.instr || r.p.instrumento === st.instr) && (!st.estado || r.p.estado === st.estado) && (!st.sector || (r.p.sectores || []).includes(st.sector)) && (!st.tema || (r.p.temas || []).includes(st.tema)) && (!st.ocultar || !r.cribado.length) && (!st.verif || r.p.verificado))
    return { pr, q, rows, vis }
  }

  function render() {
    const { pr, q, rows, vis } = results()
    const key = st.perfil + '|' + st.q.trim().toLowerCase()
    const fb = FEEDBACK[key] ||= {}
    const cnt = a => rows.filter(r => r.p.ambito === a && (!st.ocultar || !r.cribado.length)).length
    const soon = vis.filter(r => abiertaAun(r.p)).sort((a, b) => a.p.fechas.cierre.localeCompare(b.p.fechas.cierre)).slice(0, 8)
    const concepts = [...q.conceptos.keys()]
    page.innerHTML = `<div class="eyebrow">Motor neuronal de ayudas y subvenciones · ${C.programas.length} programas · UE, internacional, nacional y regional</div>
    <h1 style="margin:6px 0 14px">¿Qué financiación encaja?</h1>
    <div class="card" style="padding:14px 16px"><div class="row wrap" style="gap:12px">
      <input type="search" id="bq" value="${esc(st.q)}" placeholder="Describe el proyecto: p. ej. «pasaporte digital de producto para encofrados de plástico reciclado en consorcio europeo»" style="flex:1;min-width:380px;height:42px;font-size:15px">
      <label class="fld" style="min-width:300px"><span>Para quién</span><select id="bp"><optgroup label="CUEVA y socios">${PERFILES.map(p => `<option value="${p.id}" ${p.id === st.perfil ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}</optgroup><optgroup label="Proyectos CUEVA">${C.proyectos.map(p => `<option value="${p.id}" ${p.id === st.perfil ? 'selected' : ''}>${esc(p.nombre)}</option>`).join('')}</optgroup></select></label>
      <label class="fld"><span>Modelo</span><div class="seg" id="bm">${[['mlp', 'Red neuronal'], ['bm25', 'BM25'], ['dense', 'Vectores']].map(([k, n]) => `<button data-v="${k}" class="${st.modelo === k ? 'on' : ''}">${n}</button>`).join('')}</div></label></div>
      <div class="row wrap small" style="margin-top:10px;gap:14px">
        <label class="row">Beneficiario <select data-c="tipo">${['Pyme', 'Startup', 'Gran empresa', 'Centro tecnológico', 'Universidad', 'Administración pública', 'Asociación/clúster', 'Consorcio'].map(t => `<option ${t === pr.tipo ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="row">Territorio <select data-c="territorio"><option value="">Sin sede definida</option>${CCAA.map(c => `<option ${c === pr.territorio ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
        <label class="row">TRL <input type="number" min="1" max="9" value="${pr.trl || ''}" data-c="trl" style="width:58px"></label>
        <label class="row">Presupuesto € <input type="number" step="10000" value="${pr.presupuesto || ''}" data-c="presupuesto" style="width:120px"></label>
        <label class="row"><input type="checkbox" data-c="consorcio" ${pr.consorcio ? 'checked' : ''}> Con consorcio</label>
        <button class="btn sm ghost" id="breset">Restablecer perfil</button></div></div>

    <div class="grid3" style="grid-template-columns:230px 1fr 320px;margin-top:14px;align-items:start">
      <div class="card" style="position:sticky;top:0"><h4>Ámbito</h4>${['UE', 'Internacional', 'Nacional', 'Regional'].map(a => `<label class="row small" style="margin:6px 0"><input type="checkbox" data-amb="${a}" ${st.amb.has(a) ? 'checked' : ''}><span class="dot" style="background:${AMBITO_COL[a]}"></span>${a}<span class="mono dim" style="margin-left:auto">${cnt(a)}</span></label>`).join('')}
        <div class="sep"></div>
        <label class="fld"><span>Comunidad (regionales)</span><select data-f="ccaa"><option value="">Todas</option>${CCAA.map(c => `<option ${c === st.ccaa ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
        <label class="fld" style="margin-top:8px"><span>Instrumento</span><select data-f="instr"><option value="">Todos</option>${[...new Set(C.programas.map(p => p.instrumento))].sort().map(c => `<option ${c === st.instr ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
        <label class="fld" style="margin-top:8px"><span>Estado</span><select data-f="estado"><option value="">Todos</option>${['Abierta', 'Prevista', 'Recurrente', 'Permanente', 'Desconocido', 'Cerrada'].map(c => `<option ${c === st.estado ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
        <label class="fld" style="margin-top:8px"><span>Sector</span><select data-f="sector"><option value="">Todos</option>${Object.keys(SECTORES).map(c => `<option value="${c}" ${c === st.sector ? 'selected' : ''}>${sectorName(c)}</option>`).join('')}</select></label>
        <label class="fld" style="margin-top:8px"><span>Tema</span><select data-f="tema"><option value="">Todos</option>${Object.keys(TEMAS).map(c => `<option value="${c}" ${c === st.tema ? 'selected' : ''}>${temaName(c)}</option>`).join('')}</select></label>
        <div class="sep"></div><label class="row small"><input type="checkbox" id="bo" ${st.ocultar ? 'checked' : ''}> Ocultar descartados por cribado</label>
        <label class="row small" style="margin-top:6px"><input type="checkbox" id="bv" ${st.verif ? 'checked' : ''}> Solo fichas verificadas</label>
        <div class="sep"></div><button class="btn sm" id="bcsv">Exportar CSV</button> <button class="btn sm" id="bfb">Juicios (${Object.values(FEEDBACK).reduce((a, o) => a + Object.keys(o).length, 0)})</button></div>

      <div>${CMP.length ? `<div class="card hi row spread" style="padding:8px 12px;margin-bottom:8px"><span class="small">${CMP.length} en el comparador</span><div class="row"><button class="btn sm pri" id="bcmp" ${CMP.length < 2 ? 'disabled' : ''}>Comparar</button><button class="btn sm ghost" id="bcmpx">Vaciar</button></div></div>` : ''}<div class="row spread" style="margin-bottom:8px"><span class="small mut">${vis.length} resultados · ${rows.filter(r => r.cribado.length).length} descartados por cribado</span><span class="tiny dim">Puntuación 0–100 relativa a esta búsqueda</span></div>
        ${vis.slice(0, st.n).map((r, i) => row(r, i, fb)).join('') || '<div class="card mut">Sin resultados con estos filtros.</div>'}
        ${vis.length > st.n ? `<button class="btn" id="bmore" style="width:100%">Ver ${Math.min(40, vis.length - st.n)} más</button>` : ''}</div>

      <div class="col" style="position:sticky;top:0">
        <div class="card"><h4>Cómo ha entendido la búsqueda</h4><div class="row wrap" style="margin-top:8px;gap:6px">${concepts.map(c => `<span class="pill acc">${esc(CONCEPTOS[c][0])}</span>`).join('') || '<span class="small mut">Sin conceptos de la ontología; se usa solo el texto.</span>'}</div>
          <p class="tiny mut" style="margin-top:8px">Expansión: ${esc(q.extra.slice(0, 14).join(', ') || '—')}</p>
          <p class="tiny mut">Lemas en el vocabulario del modelo: ${q.toks.filter(t => M.emb.idx.has(t)).length}/${q.toks.length}</p></div>
        <div class="card"><h4>Por ámbito (top 30)</h4>${hbars(['UE', 'Internacional', 'Nacional', 'Regional'].map(a => ({ label: a, value: vis.slice(0, 30).filter(r => r.p.ambito === a).length, color: AMBITO_COL[a] })), { w: 280, labelW: 100 })}</div>
        <div class="card"><h4>Próximos cierres</h4>${soon.map(r => `<div class="row spread small" style="padding:4px 0;border-bottom:1px solid var(--line);cursor:pointer" data-open="${r.p.id}"><span>${esc(r.p.nombre.slice(0, 40))}</span><span class="tiny">${cierre(r.p)}</span></div>`).join('') || '<p class="small mut">Sin fechas de cierre en los resultados visibles.</p>'}</div>
      </div></div>`
    bind(key)
  }
  function row(r, i, fb) {
    const p = r.p, open = st.open === p.id, g = fb[p.id]
    return `<div class="card" style="padding:12px 14px;margin-bottom:8px;${open ? 'border-color:rgba(25,211,181,.5)' : ''}">
      <div class="row" style="align-items:flex-start;gap:12px"><div style="width:46px;text-align:center"><div class="mono" style="font-size:20px;font-weight:600;color:${r.pct >= 75 ? 'var(--acc)' : r.pct >= 50 ? '#7fe0c9' : 'var(--mut)'}">${r.pct}</div><div class="tiny dim">#${i + 1}</div></div>
      <div class="grow"><div class="row wrap" style="gap:6px">${ambitoPill(p.ambito)} ${estadoPill(p.estado)} <span class="pill mut">${esc(p.instrumento)}</span>${p.verificado ? '<span class="pill ok">✓</span>' : ''}${p.consorcio === 'Obligatorio' ? '<span class="pill warn">consorcio</span>' : ''}${p.calc ? `<span class="pill acc2">calculadora ${p.calc}</span>` : ''}</div>
        <b style="display:block;margin-top:6px;font-size:14.5px;cursor:pointer" data-open="${p.id}">${esc(p.nombre)}</b>
        <div class="small mut">${esc(p.organismo || '')} · ${esc(p.territorio)} · ${esc(intensidadTxt(p))} · cierre ${cierre(p)}</div>
        <div class="small" style="margin-top:4px">${esc((p.descripcion || '').slice(0, 220))}${(p.descripcion || '').length > 220 ? '…' : ''}</div>
        ${r.cribado.length ? `<div class="small bad" style="margin-top:4px">⛔ ${r.cribado.map(esc).join(' · ')}</div>` : ''}
        ${open && st.modelo !== 'mlp' ? `<div class="sep"></div><p class="small mut">La explicación por rasgos corresponde a la red neuronal. Cambia el modelo a «Red neuronal» para verla.</p>` : ''}${open && st.modelo === 'mlp' ? `<div class="sep"></div><h4>Por qué aparece aquí</h4>${explainHtml(r, FEATURES)}<p class="tiny mut">Contribución de cada rasgo a la puntuación de la red (gradiente × entrada frente a un valor neutro 0,5). Verde suma, rojo resta.</p>` : ''}</div>
      <div class="col" style="gap:4px;align-items:flex-end"><button class="btn sm" data-x="${p.id}">${open ? 'Cerrar' : 'Por qué'}</button><button class="btn sm" data-open="${p.id}">Ficha</button><button class="btn sm ${SEG.get(p.id) ? 'on' : ''}" data-seg="${p.id}">${SEG.get(p.id) ? '✓ Sigo' : 'Seguir'}</button><label class="row tiny" title="Añadir al comparador"><input type="checkbox" data-cmp="${p.id}" ${CMP.includes(p.id) ? 'checked' : ''}> comparar</label>
        <div class="seg" title="Tu juicio entrena el modelo"><button data-fb="${p.id}|3" class="${g === 3 ? 'on' : ''}">👍</button><button data-fb="${p.id}|0" class="${g === 0 ? 'on' : ''}">👎</button></div></div></div></div>`
  }
  function bind(key) {
    const $ = s => page.querySelector(s)
    $('#bq').oninput = debounce(e => { st.q = e.target.value; st.open = null; const pos = e.target.selectionStart; render(); const n = $('#bq'); n.focus(); n.setSelectionRange(pos, pos) }, 280)
    $('#bp').onchange = e => { st.perfil = e.target.value; st.custom = null; render() }
    $('#bm').onclick = e => { const b = e.target.closest('button'); if (b) { st.modelo = b.dataset.v; render() } }
    page.querySelectorAll('[data-c]').forEach(el => el.onchange = () => { st.custom ||= {}; const k = el.dataset.c; st.custom[k] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? (el.value === '' ? null : +el.value) : (el.value || null); render() })
    $('#breset').onclick = () => { st.custom = null; render() }
    page.querySelectorAll('[data-amb]').forEach(el => el.onchange = () => { el.checked ? st.amb.add(el.dataset.amb) : st.amb.delete(el.dataset.amb); render() })
    page.querySelectorAll('[data-f]').forEach(el => el.onchange = () => { st[el.dataset.f] = el.value; render() })
    $('#bo').onchange = e => { st.ocultar = e.target.checked; render() }
    $('#bv').onchange = e => { st.verif = e.target.checked; render() }
    $('#bmore')?.addEventListener('click', () => { st.n += 40; render() })
    page.querySelectorAll('[data-open]').forEach(el => el.onclick = () => openPrograma(el.dataset.open))
    page.querySelectorAll('[data-seg]').forEach(el => el.onclick = () => { SEG.toggle(el.dataset.seg); toast(SEG.get(el.dataset.seg) ? 'Añadida al seguimiento' : 'Quitada del seguimiento'); render() })
    page.querySelectorAll('[data-cmp]').forEach(el => el.onchange = () => { toggleCmp(el.dataset.cmp); render() })
    $('#bcmp')?.addEventListener('click', openComparador)
    $('#bcmpx')?.addEventListener('click', () => { CMP.length = 0; render() })
    page.querySelectorAll('[data-x]').forEach(el => el.onclick = () => { st.open = st.open === el.dataset.x ? null : el.dataset.x; render() })
    page.querySelectorAll('[data-fb]').forEach(el => el.onclick = () => { const [id, g] = el.dataset.fb.split('|'); const fb = FEEDBACK[key] ||= {}; if (fb[id] === +g) delete fb[id]; else fb[id] = +g; toast('Juicio registrado. Reentrena en Laboratorio IA para aplicarlo.'); render() })
    $('#bcsv').onclick = () => { const { vis } = results(); download('ayudas.csv', csv(vis.map((r, i) => ({ i: i + 1, ...r.p, pct: r.pct, crib: r.cribado.join(' | '), intens: intensidadTxt(r.p), cierre: r.p.fechas?.cierre })), [['Rango', 'i'], ['Puntuación', 'pct'], ['Programa', 'nombre'], ['Organismo', 'organismo'], ['Ámbito', 'ambito'], ['Territorio', 'territorio'], ['Instrumento', 'instrumento'], ['Estado', 'estado'], ['Cierre', 'cierre'], ['Intensidad e importe', 'intens'], ['Verificado', r => r.verificado ? 'sí' : 'no'], ['Cribado', 'crib'], ['URL', 'url']]), 'text/csv;charset=utf-8') }
    $('#bfb').onclick = () => download('juicios-ayudas.json', JSON.stringify(FEEDBACK, null, 2), 'application/json')
  }
  const onExt = () => render()
  addEventListener('cueva-cmp', onExt); addEventListener('cueva-seguimiento', onExt)
  render()
  return () => { removeEventListener('cueva-cmp', onExt); removeEventListener('cueva-seguimiento', onExt) }
}
