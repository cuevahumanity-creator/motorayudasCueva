// Sala Laboratorio IA: transparencia del modelo y reentrenamiento en el navegador.
import { h, esc, num, num2, store, download } from '../util.js'
import { C, engine } from '../engine.js'
import { lines, hbars } from '../charts.js'
import { tokens } from '../ia/texto.js'
import { trainRankNet, ndcg, apAt, mrr, FEATURES } from '../ia/ranker.js'
import { buildGroups } from '../ia/etiquetado.js'
import { FEEDBACK } from './buscador.js'
import { toast } from '../ui.js'

export function mountLaboratorio(stage) {
  const page = h('div', { class: 'page grid-bg' }); stage.append(page)
  const M = engine(), I = C.informe, st = store.state.lab ||= { w: 'trazabilidad', re: null }
  const evalG = (groups, sc) => { const a = { ndcg: [], map: [], mrr: [] }; for (const g of groups) { const rel = new Map(g.ids.map((id, i) => [id, g.y[i]]).filter(x => x[1] > 0)); if (![...rel.values()].some(v => v >= 2)) continue; const r = g.ids.map((id, i) => [id, sc(g.X[i])]).sort((x, y) => y[1] - x[1]).map(x => x[0]); a.ndcg.push(ndcg(r, rel, 10)); a.map.push(apAt(r, rel)); a.mrr.push(mrr(r, rel)) } const m = x => x.reduce((p, q) => p + q, 0) / Math.max(1, x.length); return { ndcg: m(a.ndcg), map: m(a.map), mrr: m(a.mrr), n: a.ndcg.length } }

  function feedbackOverrides() { // juicios del buscador sobre perfiles de proyecto → etiquetas manuales
    const o = JSON.parse(JSON.stringify(C.etiquetas || {})); let n = 0
    for (const [key, m] of Object.entries(FEEDBACK)) { const pid = key.split('|')[0]; if (!pid.startsWith('p-')) continue; o[pid] ||= {}; for (const [g, v] of Object.entries(m)) { o[pid][g] = v; n++ } }
    return { o, n }
  }
  function retrain() {
    const { o, n } = feedbackOverrides(), t0 = performance.now()
    const groups = buildGroups(M, C.proyectos, o)
    const before = evalG(groups, x => M.mlp.score(x))
    const r = trainRankNet(groups, { epochs: 160, maxPairs: 30000 })
    const after = evalG(groups, x => r.model.score(x))
    st.re = { before, after, n, ms: performance.now() - t0, curve: r.curve, model: r.model }
    render()
  }
  function render() {
    const met = I.metricas, best = Object.entries(met).sort((a, b) => b[1].ndcg10 - a[1].ndcg10)[0][0]
    const nb = M.emb.neighbours(tokens(st.w)[0] || '', 12)
    page.innerHTML = `<div class="eyebrow">Laboratorio IA · modelo entrenado en este equipo, sin servicios externos</div><h1 style="margin:6px 0 14px">Cómo aprende el motor de ayudas</h1>
    <div class="kpis"><div class="kpi"><small>Corpus de entrenamiento</small><b>${num(I.corpus.fragmentos)}</b><em>fragmentos · ${num2(I.corpus.caracteres / 1e6, 1)} M caracteres de normativa local + catálogo</em></div><div class="kpi"><small>Vocabulario</small><b>${num(I.vocab)}</b><em>lemas × ${M.emb.k} dimensiones (int8)</em></div><div class="kpi acc"><small>Perfiles de entrenamiento</small><b>${I.perfiles}</b><em>${I.programas} programas · ${num(I.pares)} pares ordenados</em></div><div class="kpi acc2"><small>nDCG@10 validación cruzada</small><b>${num2(met[best].ndcg10, 3)}</b><em>${esc(best)}</em></div><div class="kpi"><small>Carga del motor</small><b>${num(M.loadMs)} ms</b><em>índices y vectores en el navegador</em></div></div>
    <div class="grid2" style="margin-top:14px;align-items:start">
      <div class="card"><h3>1 · Incrustaciones semánticas propias</h3><p class="small mut">Matriz de coocurrencias (ventana 4, ponderada por distancia) → PPMI con suavizado de contexto 0,75 → SVD aleatorizada (3 iteraciones de potencia) → vectores U·Σ^½ normalizados. Documentos: media SIF menos la primera componente común.</p>
        <h4 style="margin-top:8px">Espectro (valores singulares)</h4>${lines([{ color: '#4aa8ff', pts: I.espectro.map((v, i) => [i + 1, v]), area: true }], { w: 520, h: 140, xLabel: 'componente', fmtX: v => num(v) })}
        <h4 style="margin-top:8px">Vecinos semánticos</h4><div class="row"><input type="search" id="lw" value="${esc(st.w)}" style="flex:1" placeholder="Escribe una palabra"></div>
        <div class="row wrap" style="margin-top:8px;gap:6px">${nb.map(([w, s]) => `<span class="pill acc" title="coseno ${s.toFixed(3)}">${esc(w)} · ${s.toFixed(2)}</span>`).join('') || '<span class="small mut">Fuera del vocabulario.</span>'}</div>
        <div class="sep"></div>${Object.entries(I.vecinos).slice(0, 8).map(([w, n]) => `<div class="small" style="padding:2px 0"><b>${esc(w)}</b> → <span class="mut">${esc(n.map(x => x[0]).join(', '))}</span></div>`).join('')}</div>
      <div class="card"><h3>2 · Ranker neuronal</h3><p class="small mut">Doce rasgos explicables por par perfil–programa → red 12·16·1 (tanh) → pérdida RankNet por pares ponderada por diferencia de grado (×3 si interviene un juicio editorial), Adam (lr 0,02) y L2. Las reglas de exclusión se aplican aparte como cribado explicado.</p>
        <h4>Validación cruzada (5 particiones por familia de proyecto)</h4><table class="t"><tr><th>Modelo</th><th class="n">nDCG@5</th><th class="n">nDCG@10</th><th class="n">MAP</th><th class="n">MRR</th><th class="n">P@5</th></tr>${Object.entries(met).map(([k, m]) => `<tr ${k === best ? 'class="sel"' : ''}><td>${esc(k)}</td><td class="n">${num2(m.ndcg5, 3)}</td><td class="n">${num2(m.ndcg10, 3)}</td><td class="n">${num2(m.map, 3)}</td><td class="n">${num2(m.mrr, 3)}</td><td class="n">${num2(m.p5, 3)}</td></tr>`).join('')}</table>
        <h4 style="margin-top:10px">Curva de pérdida</h4>${lines([{ color: '#19d3b5', pts: I.curva.map((v, i) => [i * 4, v]) }], { w: 520, h: 140, xLabel: 'época', yLabel: 'pérdida', fmtX: v => num(v), fmtY: v => num2(v, 3), yMin: 0 })}
        <h4 style="margin-top:10px">Importancia por permutación (caída de nDCG@10)</h4>${hbars(I.importancia.map(f => ({ label: f.label, value: Math.max(0, f.delta), color: '#ff8a3d' })).sort((a, b) => b.value - a.value), { w: 520, labelW: 210, fmt: v => num2(v, 3) })}</div></div>
    <div class="grid2" style="margin-top:14px;align-items:start">
      <div class="card"><h3>3 · Etiquetas de relevancia</h3><p class="small mut">${I.perfiles} perfiles (19 proyectos y dos variantes de territorio y beneficiario cada uno). Grado 0–3 por etiquetado débil auditable (temas y sectores marcados por EDRO / CUEVA en cada proyecto, compatibilidad de reglas) y ${I.manuales} juicios manuales que prevalecen. Distribución 0/1/2/3: ${I.distribucion.join(' / ')}.</p>
        <div style="max-height:320px;overflow:auto">${I.etiquetas.filter(e => !e.id.includes('~')).map(e => `<div style="padding:5px 0;border-bottom:1px solid var(--line)"><b class="small">${esc(C.proyectos.find(p => p.id === e.id)?.nombre || e.id)}</b><div class="tiny mut">${e.rel.slice(0, 6).map(([id, g]) => esc((C.programas.find(p => p.id === id)?.nombre || id).slice(0, 40)) + ' (' + g + ')').join(' · ')}</div></div>`).join('')}</div>
        <p class="tiny dim">Límite: las etiquetas débiles reflejan el criterio de EDRO / CUEVA sobre temas y sectores, no resultados de concesión. Las métricas miden coherencia con ese criterio.</p></div>
      <div class="card hi"><h3>4 · Aprender de tu criterio</h3><p class="small">En el buscador, marca 👍 o 👎 en los resultados de un proyecto. Aquí se convierten en etiquetas manuales y la red se reentrena en este navegador.</p>
        <p class="small">Juicios disponibles: <b>${feedbackOverrides().n}</b> sobre perfiles de proyecto (${Object.values(FEEDBACK).reduce((a, o) => a + Object.keys(o).length, 0)} en total).</p>
        <div class="row"><button class="btn pri" id="lre">Reentrenar ahora</button><button class="btn" id="lexp" ${st.re ? '' : 'disabled'}>Exportar modelo</button><button class="btn" id="lapl" ${st.re ? '' : 'disabled'}>Usar en esta sesión</button></div>
        ${st.re ? `<table class="t" style="margin-top:10px"><tr><th></th><th class="n">nDCG@10</th><th class="n">MAP</th><th class="n">MRR</th></tr><tr><td>Modelo de la compilación</td><td class="n">${num2(st.re.before.ndcg, 3)}</td><td class="n">${num2(st.re.before.map, 3)}</td><td class="n">${num2(st.re.before.mrr, 3)}</td></tr><tr class="sel"><td>Reentrenado (${num(st.re.ms)} ms)</td><td class="n">${num2(st.re.after.ndcg, 3)}</td><td class="n">${num2(st.re.after.map, 3)}</td><td class="n">${num2(st.re.after.mrr, 3)}</td></tr></table>${lines([{ color: '#ff8a3d', pts: st.re.curve.map((v, i) => [i, v]) }], { w: 520, h: 120, xLabel: 'época', fmtX: v => num(v), fmtY: v => num2(v, 3), yMin: 0 })}<p class="tiny mut">Reentrenamiento rápido con 30.000 pares muestreados y 160 épocas; métricas sobre los mismos perfiles (ajuste, no validación). Para incorporar los juicios de forma permanente, exporta los juicios del buscador y añádelos a herramientas/etiquetas.mjs antes de compilar.</p>` : ''}</div></div>`
    const w = page.querySelector('#lw'); w.onchange = () => { st.w = w.value; render() }
    page.querySelector('#lre').onclick = () => { page.querySelector('#lre').textContent = 'Entrenando…'; setTimeout(retrain, 30) }
    page.querySelector('#lexp').onclick = () => st.re && download('ranker-reentrenado.json', JSON.stringify(st.re.model.toJSON()), 'application/json')
    page.querySelector('#lapl').onclick = () => { if (st.re) { M.mlp = st.re.model; toast('El buscador usa ahora el modelo reentrenado (solo en esta sesión).') } }
  }
  render()
  return () => { }
}
