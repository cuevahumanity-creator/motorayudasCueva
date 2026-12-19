// Sala Motor de ayudas: interfaz analítica sobre el motor normativo A02 (reglas sin cambios).
import { resolve, sample, scenarios, checklists, tests, version, moneyRound } from './_motor.js'
import { D, h, esc, num, eur, norm, download, csv, store } from './util.js'
import { waterfall, gantt, tornado, lines } from './charts.js'
import { toast } from './ui.js'

export const SC = { IND: sample('IND'), L3: sample('L3'), L1: sample('L1'), L1R: sample('L1', true) }
SC.L1R.key = 'L1'
const TABS = [['IND', 'Menorca · IND II + III'], ['L3', 'Validación · PERTE L3'], ['L1', 'Fábrica · PERTE L1'], ['L1R', 'L1 · pedido previo (ensayo de rechazo)']]
export const run = k => resolve(SC[k], Object.entries(SC).filter(([x]) => x !== k && x !== 'L1R' && k !== 'L1R').map(([, s]) => s))
const theoretical = res => moneyRound(res.grants.reduce((a, g) => a + (g.theoretical ?? 0), 0))

function steps(k, res) {
  const sc = scenarios[SC[k].key], rows = res.rows
  let gross = 0, excl = 0, amortAdj = 0, persAdj = 0
  rows.forEach(r => {
    if (r.type === 'auto') return
    const n = r.n ?? 0; if (!r.activo || !n) return
    gross += n
    if (r.b === 0) excl -= n
    else if (r.type === 'amort') amortAdj += (r.b ?? 0) - n
    else if (r.type === 'personal') persAdj += (r.b ?? 0) - n
  })
  const gg = rows.find(r => r.type === 'auto')?.b || 0
  const base = res.base ?? 0, ceil = res.ceiling
  const s = [{ label: 'Coste declarado', value: gross, kind: 'total', color: '#4aa8ff' }]
  if (excl) s.push({ label: 'Excluido o en reserva', value: excl })
  if (amortAdj) s.push({ label: 'Ajuste amortización', value: amortAdj })
  if (persAdj) s.push({ label: 'Límite 60 €/h', value: persAdj })
  if (gg) s.push({ label: 'Generales 15 %', value: gg })
  s.push({ label: 'Base financiable', value: base, kind: 'total', color: '#19d3b5' })
  if (ceil != null) { s.push({ label: 'Techo de ayuda', value: ceil, kind: 'total', color: '#3ddc84' }); s.push({ label: 'Resto sobre base', value: moneyRound(base - ceil), kind: 'total', color: '#ff8a3d' }) }
  else s.push({ label: 'Techo bloqueado', value: 0, kind: 'total', color: '#ff5d5d' })
  return s
}

function tree(k, res) {
  const s = SC[k], key = s.key, isIND = key === 'IND'
  const st = x => s.values[x] === 'no' ? 'bad' : s.values[x] === 'yes' ? (s.fail || s.notas[x]?.trim() ? 'ok' : 'warn') : 'warn'
  const groups = [
    ['Requisitos', checklists[key].map(x => [tests[x][0], st(x)])],
    ['Umbrales', res.grants.map(g => [`${g.pr}: ${eur(g.sum)} ≥ ${eur(g.min)}`, !g.participates ? 'mut' : g.ok ? 'ok' : 'bad'])],
    ['Fechas', [[isIND ? 'Ventana IND y primera factura' : 'Solicitud antes del compromiso', res.fail.some(f => /Fecha|Pedido|Gasto previo|Primera factura/.test(f)) ? 'bad' : (s.ref && s.prior ? 'ok' : 'warn')]]],
    ['Minimis', key === 'L1' ? [['No aplica a L1 en el motor', 'mut']] : [[s.spent === '' ? 'Saldo sin documentar' : 'Saldo ' + eur(Math.max(0, 300000 - +s.spent)), s.spent === '' ? 'warn' : res.fail.some(f => /minimis/.test(f)) ? 'bad' : 'ok']]],
    ['Baremo', isIND ? [['No aplica en IND', 'mut']] : [['Solvencia ≥ 8/20', s.solvencia === '' ? 'warn' : +s.solvencia >= 8 ? 'ok' : 'bad'], ['Calidad ≥ 35/80', s.calidad === '' ? 'warn' : +s.calidad >= 35 ? 'ok' : 'bad']]]
  ]
  const col = { ok: '#3ddc84', warn: '#f5b83d', bad: '#ff5d5d', mut: '#5d717c' }
  const leaves = groups.flatMap(g => g[1]).length, W = 900, rowH = 21, GAP = 14, H = Math.max(260, leaves * rowH + groups.length * GAP + 30)
  const rootC = res.status === 'Bloqueado' ? 'bad' : res.status === 'Por acreditar' ? 'warn' : 'ok'
  let y = 18, s2 = `<svg class="chart tree" viewBox="0 0 ${W} ${H}">`
  const rx = 20, ry = H / 2
  s2 += `<rect x="${rx}" y="${ry - 22}" width="150" height="44" rx="10" style="fill:var(--chip)" stroke="${col[rootC]}" stroke-width="2"/><text x="${rx + 75}" y="${ry - 3}" text-anchor="middle" style="font-weight:600">${esc(res.status)}</text><text x="${rx + 75}" y="${ry + 13}" text-anchor="middle" style="fill:var(--mut);font-size:10px">${esc(scenarios[key].line)}</text>`
  for (const [gname, items] of groups) {
    const gy = y + (items.length - 1) * rowH / 2, worst = items.some(i => i[1] === 'bad') ? 'bad' : items.some(i => i[1] === 'warn') ? 'warn' : items.every(i => i[1] === 'mut') ? 'mut' : 'ok'
    s2 += `<path d="M${rx + 150},${ry} C${rx + 210},${ry} ${rx + 200},${gy} ${rx + 260},${gy}" fill="none" stroke="${col[worst]}" stroke-opacity=".7" stroke-width="1.6"/>`
    s2 += `<rect x="${rx + 260}" y="${gy - 12}" width="110" height="24" rx="6" style="fill:var(--chip)" stroke="${col[worst]}"/><text x="${rx + 315}" y="${gy + 4}" text-anchor="middle">${esc(gname)}</text>`
    for (const [t, c] of items) {
      s2 += `<path d="M${rx + 370},${gy} C${rx + 400},${gy} ${rx + 390},${y} ${rx + 420},${y}" fill="none" stroke="${col[c]}" stroke-opacity=".55"/>`
      s2 += `<circle cx="${rx + 426}" cy="${y}" r="4.5" fill="${col[c]}"/><text x="${rx + 438}" y="${y + 4}">${esc(t)}</text>`
      y += rowH
    }
    y += GAP
  }
  return s2 + '</svg>'
}

function sensitivity(k) {
  const s = SC[k], base = theoretical(run(k)), rows = []
  s.items.forEach((it, i) => {
    if (!it.activo || !(+it.importe > 0)) return
    const orig = it.importe
    it.importe = moneyRound(orig * 0.8); const lo = theoretical(run(k))
    it.importe = moneyRound(orig * 1.2); const hi = theoretical(run(k))
    it.importe = orig
    rows.push({ label: scenarios[s.key].rows[i][1], lo, hi })
  })
  return { base, rows: rows.sort((a, b) => Math.abs(b.hi - b.lo) - Math.abs(a.hi - a.lo)) }
}

function thresholdSweep(k) {
  const s = SC[k], i = s.items.findIndex((it, j) => scenarios[s.key].rows[j][3] === 'amort' && it.activo)
  if (i < 0) return ''
  const it = s.items[i], orig = it.uso, pts = []
  for (let u = 0; u <= 100; u += 5) { it.uso = u; const r = run(k); pts.push([u, r.base ?? 0]) }
  it.uso = orig
  const min = s.key === 'L1' ? 500000 : s.key === 'L3' ? 35000 : 5000
  const cross = pts.find(p => p[1] >= min)
  return `<h4>Umbral · uso de «${esc(scenarios[s.key].rows[i][1])}»</h4>${lines([{ color: '#19d3b5', pts, area: true, dots: false }, { color: '#ff5d5d', pts: [[0, min], [100, min]], dash: '5 4', width: 1.5 }, { color: '#ff8a3d', pts: [[+orig, 0], [+orig, Math.max(...pts.map(p => p[1]))]], width: 1.5 }], { w: 680, h: 230, xLabel: 'uso en proyecto (%)', yLabel: 'base €', fmtX: v => num(v) })}
  <p class="small">${cross ? `La base alcanza el mínimo de ${eur(min)} a partir de un uso del <b class="acc">${cross[0]} %</b>` : `La base no alcanza ${eur(min)} con ningún uso`} (resto de partidas constante; actual ${orig} %).</p>`
}

export function mountAyudas(stage) {
  const page = h('div', { class: 'page grid-bg' }); stage.append(page)
  let cur = ['IND', 'L3', 'L1', 'L1R'].includes(store.state.calc) ? store.state.calc : 'IND', rq = '', rl = ''

  function render() {
    const s = SC[cur], key = s.key, sc = scenarios[key], res = run(cur)
    const all = Object.fromEntries(TABS.map(([k]) => [k, run(k)]))
    const pillC = x => x === 'Bloqueado' ? 'bad' : x === 'Por acreditar' ? 'warn' : 'ok'
    const sens = sensitivity(cur)
    page.innerHTML = `<div class="row spread" style="margin-bottom:12px"><div><div class="eyebrow">Motor normativo ${esc(version)} · reglas idénticas a A02</div><h1>Simulación de ayudas</h1></div>
    <div class="row"><button class="btn" id="aexp">Exportar escenarios JSON</button><label class="btn" style="position:relative;overflow:hidden">Abrir JSON<input type="file" accept="application/json" id="aimp" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label><button class="btn" id="areset">Restaurar ejemplos</button></div></div>
    <div class="grid4" style="margin-bottom:14px">${TABS.map(([k, n]) => { const r = all[k]; return `<button class="card ${k === cur ? 'hi' : ''}" data-tab="${k}" style="text-align:left;cursor:pointer;color:inherit"><div class="row spread"><span class="eyebrow">${esc(scenarios[SC[k].key].line)}</span><span class="pill ${pillC(r.status)}">${esc(r.status)}</span></div><h3 style="margin:6px 0">${esc(n)}</h3><div class="row spread small"><span class="mut">Base</span><b class="mono">${eur(r.base)}</b></div><div class="row spread small"><span class="mut">Techo</span><b class="mono ${r.ceiling == null ? 'bad' : 'ok'}">${r.ceiling == null ? 'bloqueado' : eur(r.ceiling)}</b></div></button>` }).join('')}</div>

    <div class="grid2" style="grid-template-columns:1.25fr 1fr;align-items:start">
      <div class="card"><div class="row spread"><div><div class="eyebrow">${esc(sc.area)} · ${esc(sc.tag)}</div><h2 style="margin-top:4px">${esc(sc.title)}</h2></div><span class="pill warn">${esc(sc.deadline)}</span></div>
        <p class="small mut">${esc(sc.brief)}</p>
        <div class="scrollx"><table class="t" style="margin-top:8px"><tr><th></th><th>Partida</th><th>Prog.</th><th class="n">Importe sin IVA</th><th class="n">Detalle</th><th>Justificante</th><th class="n">Computable</th><th>Estado</th></tr>
        ${res.rows.map((r, i) => r.type === 'auto' ? `<tr><td></td><td>${esc(r.label)}</td><td>${esc(r.pr)}</td><td class="n">—</td><td></td><td></td><td class="n">${eur(r.b, 2)}</td><td><span class="pill acc">${esc(r.tag)}</span></td></tr>` : `<tr title="${esc(r.why)}"><td><input type="checkbox" data-i="${i}" data-f="activo" ${s.items[i].activo ? 'checked' : ''} aria-label="Activa"></td><td>${esc(r.label)}<br><span class="tiny dim">${esc(r.type)}</span></td><td>${esc(r.pr)}</td>
          <td class="n"><input type="number" min="0" step="100" value="${s.items[i].importe}" data-i="${i}" data-f="importe"></td>
          <td class="n">${r.type === 'amort' ? `<input type="number" style="width:52px" value="${s.items[i].meses}" data-i="${i}" data-f="meses" title="Meses en proyecto">/<input type="number" style="width:58px" value="${s.items[i].vida}" data-i="${i}" data-f="vida" title="Vida útil (meses)"> m ·<input type="number" style="width:52px" value="${s.items[i].uso}" data-i="${i}" data-f="uso" title="Uso %">%` : r.type === 'personal' ? `<input type="number" style="width:80px" value="${s.items[i].horas}" data-i="${i}" data-f="horas" title="Horas"> h` : ''}</td>
          <td><input type="text" style="width:110px" value="${esc(s.items[i].justificante)}" data-i="${i}" data-f="justificante" placeholder="ID factura"></td>
          <td class="n">${r.b == null ? '—' : eur(r.b, 2)}</td><td><span class="pill ${r.tag === 'Excluido' || r.tag === 'En reserva' ? 'warn' : r.tag === 'Revisar' ? 'bad' : r.tag === 'Retirado' || r.tag === 'Sin gasto' ? 'mut' : 'acc'}">${esc(r.tag)}</span></td></tr>`).join('')}
        </table></div>
        <p class="tiny mut">Pasa el cursor por una fila para leer la regla aplicada. Un mismo justificante activo en dos escenarios bloquea el cálculo.</p>
        <div class="sep"></div><h4>Cascada · del coste declarado al techo</h4>${waterfall(steps(cur, res), { w: 700, h: 230 })}
      </div>
      <div class="col">
        <div class="card hi"><div class="row spread"><h3>Resultado</h3><span class="pill ${pillC(res.status)}">${esc(res.status)}</span></div>
          <div class="kpis" style="margin-top:10px;grid-template-columns:1fr 1fr"><div class="kpi"><small>Coste del escenario</small><b>${eur(res.raw)}</b><em>incluye partidas fuera de base</em></div><div class="kpi acc"><small>Base propuesta</small><b>${eur(res.base)}</b><em>tras exclusiones y ajustes</em></div><div class="kpi ${res.ceiling == null ? 'bad' : 'acc'}"><small>Techo de ayuda</small><b>${res.ceiling == null ? 'Bloqueado' : eur(res.ceiling)}</b><em>${res.grants.map(g => g.pr + ' ' + (g.rate * 100) + ' %').join(' · ')}</em></div><div class="kpi acc2"><small>Coste neto menos techo</small><b>${eur(res.net)}</b><em>aportación mínima teórica</em></div></div>
          ${res.fail.length ? `<h4 style="margin-top:12px" class="bad">Bloqueos (${res.fail.length})</h4>${res.fail.map(f => `<div class="small" style="padding:3px 0">⛔ ${esc(f)}</div>`).join('')}` : ''}
          ${res.need.length ? `<h4 style="margin-top:12px" class="warn">Por acreditar (${res.need.length})</h4>${res.need.slice(0, 14).map(f => `<div class="small mut" style="padding:2px 0">◌ ${esc(f)}</div>`).join('')}${res.need.length > 14 ? `<div class="tiny dim">… y ${res.need.length - 14} más</div>` : ''}` : ''}
          ${res.explain.map(e => `<div class="note info">${esc(e)}</div>`).join('')}
        </div>
        <div class="card"><h3>Datos del expediente</h3><div class="fgrid" style="margin-top:8px">
          <label class="fld"><span>Fecha de solicitud</span><input type="date" value="${esc(s.ref)}" data-s="ref"></label>
          <label class="fld"><span>${key === 'IND' ? 'Primera factura' : 'Primer compromiso o gasto'}</span><input type="date" value="${esc(s.prior)}" data-s="prior"></label>
          ${key !== 'L1' ? `<label class="fld"><span>Minimis concedido en 3 años (€)</span><input type="number" value="${esc(s.spent)}" data-s="spent" placeholder="por documentar"></label>` : ''}
          ${key !== 'IND' ? `<label class="fld"><span>Solvencia estimada /20</span><input type="number" value="${esc(s.solvencia)}" data-s="solvencia"></label><label class="fld"><span>Calidad técnica estimada /80</span><input type="number" value="${esc(s.calidad)}" data-s="calidad"></label>` : ''}
        </div>
        <h4 style="margin-top:12px">Comprobaciones</h4>
        <div style="max-height:520px;overflow:auto;padding-right:6px">${checklists[key].map(x => `<div style="padding:6px 0;border-bottom:1px solid var(--line)"><div class="row spread"><span class="small"><b>${esc(tests[x][0])}</b></span><div class="seg" data-t="${x}">${['yes', 'pending', 'no'].map(v => `<button data-v="${v}" class="${(s.values[x] || 'pending') === v ? 'on' : ''}">${v === 'yes' ? 'Sí' : v === 'no' ? 'No' : '—'}</button>`).join('')}</div></div><div class="tiny mut">${esc(tests[x][1])}</div><input type="text" style="width:100%;margin-top:4px;height:26px" placeholder="Referencia documental (sin datos personales)" value="${esc(s.notas[x] || '')}" data-n="${x}"></div>`).join('')}</div>
        </div>
      </div>
    </div>

    <div class="card" style="margin-top:14px"><div class="row spread"><h3>Árbol de decisión</h3><span class="tiny mut">El control jurídico y presupuestario prevalece sobre el atractivo comercial.</span></div>${tree(cur, res)}</div>
    <div class="grid2" style="margin-top:14px">
      <div class="card"><h3>Sensibilidad del techo teórico · ±20 % por partida</h3>${sens.rows.length ? tornado(sens.rows, { base: sens.base, w: 520 }) : '<p class="mut">Sin partidas activas.</p>'}<p class="tiny mut">Techo teórico antes de bloqueos y minimis. Una barra que salta a cero indica cruce del mínimo financiable.</p></div>
      <div class="card">${thresholdSweep(cur) || '<h4>Umbral</h4><p class="mut small">Este escenario no tiene partidas amortizables. Prueba Fábrica · L1.</p>'}</div>
    </div>
    <div class="card" style="margin-top:14px"><h3>Calendario</h3>${gantt(calendar(), { w: 1100, from: new Date('2026-12-01'), to: new Date('2027-10-31'), today: new Date('2026-12-17') })}
      <p class="tiny mut">16/02/2027 es una fecha calculada (dos meses desde el 17/12/2026, arts. 30–31 Ley 39/2015); la hora final no figura en la ficha consultada. Las fechas IND proceden del BOIB 159, resolución 12536, anexo 1. L1 y L3 cuentan sus plazos desde la concesión, aún desconocida.</p></div>
    <div class="card" style="margin-top:14px"><div class="row spread"><h3>Reglas contrastadas (${D.reglas.length})</h3><div class="row"><select id="rl"><option value="">Todas las líneas</option>${[...new Set(D.reglas.map(r => r.linea))].map(l => `<option ${l === rl ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select><input type="search" id="rq" placeholder="Buscar regla" value="${esc(rq)}"><button class="btn sm" id="rcsv">CSV</button></div></div>
      <div style="max-height:380px;overflow:auto;margin-top:8px"><table class="t"><tr><th>Línea</th><th>Tema</th><th>Detalle</th><th>Fuente</th></tr>${rules().map(r => `<tr><td><span class="pill acc">${esc(r.linea)}</span></td><td><b>${esc(r.tema)}</b></td><td class="small">${esc(r.detalle)}</td><td class="small mono">${esc(r.fuente)} · ${esc(r.pagina)}</td></tr>`).join('')}</table></div></div>
    <p class="tiny dim" style="margin-top:12px">La aplicación no certifica el baremo, la autenticidad documental, la viabilidad financiera ni el derecho a ayuda. Importes sin IVA. Los escenarios no se suman.</p>`
    bind()
  }
  const rules = () => { const t = norm(rq).split(/\s+/).filter(Boolean); return D.reglas.filter(r => (!rl || r.linea === rl) && t.every(x => norm(r.tema + ' ' + r.detalle + ' ' + r.fuente).includes(x))) }
  function bind() {
    page.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { cur = b.dataset.tab; render() })
    const s = SC[cur]
    page.querySelectorAll('[data-i]').forEach(el => el.onchange = () => { const it = s.items[+el.dataset.i], f = el.dataset.f; it[f] = f === 'activo' ? el.checked : f === 'justificante' ? el.value : el.value === '' ? '' : +el.value; render() })
    page.querySelectorAll('[data-s]').forEach(el => el.onchange = () => { s[el.dataset.s] = el.value; render() })
    page.querySelectorAll('[data-t]').forEach(g => g.onclick = e => { const b = e.target.closest('button'); if (!b) return; s.values[g.dataset.t] = b.dataset.v; render() })
    page.querySelectorAll('[data-n]').forEach(el => el.onchange = () => { s.notas[el.dataset.n] = el.value; render() })
    page.querySelector('#rq').oninput = e => { rq = e.target.value; const pos = e.target.selectionStart; render(); const n = page.querySelector('#rq'); n.focus(); n.setSelectionRange(pos, pos) }
    page.querySelector('#rl').onchange = e => { rl = e.target.value; render() }
    page.querySelector('#rcsv').onclick = () => download('reglas.csv', csv(rules(), [['Línea', 'linea'], ['Tema', 'tema'], ['Detalle', 'detalle'], ['Fuente', 'fuente'], ['Página', 'pagina']]), 'text/csv;charset=utf-8')
    page.querySelector('#aexp').onclick = () => download('escenarios-ayudas.json', JSON.stringify({ version, huella: D.meta.huella, escenarios: SC, resultados: Object.fromEntries(TABS.map(([k]) => [k, run(k)])) }, null, 2), 'application/json')
    page.querySelector('#areset').onclick = () => { Object.assign(SC, { IND: sample('IND'), L3: sample('L3'), L1: sample('L1'), L1R: sample('L1', true) }); SC.L1R.key = 'L1'; render(); toast('Ejemplos restaurados') }
    page.querySelector('#aimp').onchange = async e => {
      const f = e.target.files[0]; if (!f) return
      try {
        const j = JSON.parse(await f.text())
        if (j.version !== version || !j.escenarios) throw new Error('Versión o estructura distinta')
        for (const k of Object.keys(SC)) { const x = j.escenarios[k]; if (!x || !Array.isArray(x.items) || x.items.length !== SC[k].items.length || x.key !== SC[k].key || typeof x.values !== 'object' || !x.values || typeof x.notas !== 'object' || !x.notas) throw new Error('Estructura incompatible en ' + k) }
        if (!confirm('Sustituir los cuatro escenarios por los del archivo?')) return
        Object.assign(SC, j.escenarios); render(); toast('Escenarios cargados y recalculados')
      } catch (err) { toast('No se cargó: ' + err.message + '. Los cambios actuales se mantienen.') }
    }
  }
  render()
  return () => { }
}

function calendar() {
  const d = s => new Date(s)
  return [
    { label: 'PERTE · convocatoria estatal', group: true, start: d('2026-12-17'), end: d('2026-12-17') },
    { label: 'Presentación L1 y L3', start: d('2026-12-17'), end: d('2027-02-16T23:59'), color: '#19d3b5', milestone: true, note: 'cierre calculado' },
    { label: 'Atención de consultas', start: d('2026-12-17'), end: d('2027-02-01'), color: '#4aa8ff' },
    { label: 'Gastos desde el día siguiente a solicitar', start: d('2026-12-18'), end: d('2027-10-31'), color: '#5d717c', dash: true, note: 'L1 y L3: 24 meses desde concesión' },
    { label: 'IND 2027 · Illes Balears', group: true, start: d('2027-01-18'), end: d('2027-01-18') },
    { label: 'Presentación IND', start: d('2027-01-18T10:00'), end: d('2027-02-18T23:59'), color: '#ff8a3d', milestone: true },
    { label: 'Inversión instalada, facturada y pagada', start: d('2026-09-25'), end: d('2027-09-30'), color: '#ffd27a' },
    { label: 'Justificación IND', start: d('2027-09-30'), end: d('2027-10-05'), color: '#ff5d5d', milestone: true },
    { label: 'Seguimiento', group: true, start: d('2026-12-17'), end: d('2026-12-17') },
    { label: 'L2 · convocatoria específica a vigilar', start: d('2026-12-17'), end: d('2027-10-31'), color: '#b38bff', dash: true }
  ]
}
