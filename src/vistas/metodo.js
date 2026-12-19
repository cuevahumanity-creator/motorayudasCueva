// Sala Método: qué es dato, qué es modelo, procedencia y límites.
import { h, esc, num } from '../util.js'
import { C } from '../engine.js'
import { CONCEPTOS } from '../ia/texto.js'

export function mountMetodo(stage) {
  const page = h('div', { class: 'page grid-bg' }); stage.append(page)
  const m = C.meta, P = C.programas
  const bloques = [
    ['Catálogo de programas', `${P.length} fichas (UE ${P.filter(p => p.ambito === 'UE').length}, internacional ${P.filter(p => p.ambito === 'Internacional').length}, nacional ${P.filter(p => p.ambito === 'Nacional').length}, regional ${P.filter(p => p.ambito === 'Regional').length}) investigadas el 19/12/2026 en fuentes oficiales (Funding & Tenders, organismos gestores, boletines). «Verificado» solo indica que una página oficial consultada confirma el programa y sus datos clave; las cifras no confirmadas quedan vacías y explicadas en «cautelas». La convocatoria vigente prevalece.`],
    ['Motor de ayudas', `Ontología propia de ${Object.keys(CONCEPTOS).length} conceptos bilingües, lematización ligera, BM25 con expansión de consulta, incrustaciones entrenadas sobre la normativa local (PPMI + SVD aleatorizada), vectores SIF y una red RankNet de 12 rasgos explicables. Las reglas de exclusión (territorio, beneficiario, consorcio, estado, importe, TRL) se muestran como cribado y no se esconden en la puntuación.`],
    ['Etiquetas y evaluación', 'Las relevancias de entrenamiento combinan juicios manuales y un etiquetado débil auditable basado en los temas y sectores que EDRO / CUEVA asigna a cada proyecto. La validación cruzada separa familias de proyecto. Las métricas miden la coherencia con ese criterio, no la probabilidad de concesión.'],
    ['Motor de partners', 'Universo: fichas del corte PERTE, socios y expedientes del Atlas 04, directorio del ecosistema de I+D y registros RII/ANDECE. Puntuación con pesos editables sobre encaje semántico, capas de CUEVA OS, rol necesario, territorio, evidencia, relación existente y centralidad. Constructor de consorcio voraz con mejora local. Mapa t-SNE y grupos k-medias calculados al compilar.'],
    ['Capacidades y mercado', 'Las 218 capacidades, 8 capas y 9 fases proceden del Control Plane v0.4.1 tal como lo recoge el Atlas 04. Los expedientes (nodos «Oportunidad») y sus etapas proceden del mapa de oportunidades del 16/11/2026: vigencia desconocida. El índice de oportunidad es una ponderación editorial.'],
    ['Proyectos', 'Los 19 proyectos son hipótesis de trabajo ancladas en nodos del Atlas 04. Titular, TRL y presupuesto orientan la búsqueda; no son compromisos ni datos acreditados.']
  ]
  page.innerHTML = `<div class="eyebrow">Método y límites</div><h1 style="margin:6px 0 14px">Cómo leer esta plataforma</h1>
  <div class="grid2" style="align-items:start"><div class="col">${bloques.map(([t, d]) => `<div class="card"><h3>${esc(t)}</h3><p class="small mut">${esc(d)}</p></div>`).join('')}
    <div class="card"><h3>Límites</h3><ul class="small mut" style="padding-left:18px"><li>Ningún resultado acredita elegibilidad ni derecho a ayuda: revisar bases, tamaño de empresa con vinculadas, minimis, efecto incentivador y plazos oficiales.</li><li>No se ha contactado a entidades ni se presume acuerdo. Las relaciones del Atlas 04 marcadas «por contrastar» siguen pendientes.</li><li>Las posiciones territoriales de socios con ámbito autonómico son simbólicas (capital de la comunidad).</li><li>El modelo se entrena con un catálogo de pocos cientos de programas: es un asistente de priorización, no un oráculo.</li></ul></div></div>
    <div class="card"><h3>Procedencia de este corte</h3><dl class="kv"><dt>Versión</dt><dd class="mono">${esc(m.version)}</dd><dt>Compilado</dt><dd>${esc(m.generado)}</dd><dt>Huella datos</dt><dd class="mono tiny">${esc(m.huella)}</dd></dl>
      <h4 style="margin-top:10px">Archivos leídos (solo lectura)</h4>${m.origen.map(o => `<div class="src"><div class="mono tiny">${esc(o.archivo)}</div><div class="h">sha256 ${esc(o.sha256)} · ${num(o.bytes)} bytes</div></div>`).join('')}
      ${m.avisos.length ? `<h4 style="margin-top:10px">Avisos de compilación</h4><ul class="tiny mut">${m.avisos.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
      <h4 style="margin-top:10px">Reproducir</h4><pre class="mono small" style="background:var(--chip);padding:10px;border-radius:8px;white-space:pre-wrap">npm install
node herramientas/compilar.mjs
node herramientas/prueba.cjs</pre>
      <p class="tiny mut">Cartografía AU del IGN (CC BY 4.0), INE DIRCE (CC BY 4.0), three.js (MIT). Documentos de terceros bajo sus condiciones, uso interno.</p></div></div>`
  return () => { }
}
