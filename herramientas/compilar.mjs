// EDRO / CUEVA · Inteligencia de ayudas, mercado y alianzas · compilación
// Lee (sin modificar) el corte PERTE de la evolución 04, el Atlas 04 · Órbita y el catálogo
// investigado; normaliza entidades, entrena el motor y empaqueta la aplicación.
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { PROYECTOS } from './proyectos.mjs'
import { entrenar } from './entrenar.mjs'
import { ETIQUETAS } from './etiquetas.mjs'
import { CCAA, SECTORES, TEMAS } from '../src/ia/texto.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const PROJ = path.resolve(ROOT, '..'), DESK = path.resolve(PROJ, '..')
const sha = b => crypto.createHash('sha256').update(b).digest('hex')
const rel = f => path.relative(ROOT, f).replace(/\\/g, '/')
const origen = []
const leer = f => { const b = fs.readFileSync(f); origen.push({ archivo: rel(f), sha256: sha(b), bytes: b.length }); return b.toString('utf8') }
console.log('▸ Lectura de fuentes')

// ---------- 1. Corte PERTE (derivado de la evolución 04) ----------
const perteFile = path.join(PROJ, 'evolucion-04-centro-de-mando', 'app', 'datos.js')
const ctx = { window: {} }; vm.createContext(ctx); vm.runInContext(leer(perteFile), ctx)
const D4 = ctx.window.PERTE
// Edición de repositorio: sin rutas a copias locales del espacio de trabajo
{
  const P2 = JSON.parse(JSON.stringify(D4))
  const strip = o => { if (Array.isArray(o)) o.forEach(strip); else if (o && typeof o === 'object') { delete o.archivo; Object.values(o).forEach(strip) } }
  strip(P2.fichas); strip(P2.fuentes); strip(P2.normas); strip(P2.netos); strip(P2.oficial); strip(P2.oadac); strip(P2.menorca?.fuente)
  const pj = JSON.stringify(P2)
  fs.writeFileSync(path.join(ROOT, 'app', 'perte.js'), `/* Corte PERTE (derivado de la evolución 04, sin rutas locales) · huella ${sha(pj)} */\nwindow.PERTE=${pj};window.PERTE.meta.huella='${sha(pj)}';\n`)
}

// ---------- 2. Atlas 04 · Órbita ----------
const orbFile = path.join(DESK, '04 Atlas interactivo CUEVA', 'edicion-04-orbita', 'fuente', 'datos', 'orbita.json')
const ORB = JSON.parse(leer(orbFile))
const capas = ORB.capacidades.capas.map((c, i) => ({ ...c, i, texto: [c.motor, c.desc, ...ORB.capacidades.lista.filter(x => x.layer === c.id).map(x => x.title + '. ' + x.desc)].join('. ') }))

// ---------- 3. Catálogo investigado ----------
const VALID = {
  ambito: ['UE', 'Internacional', 'Nacional', 'Regional'], instrumento: ['Subvención', 'Préstamo', 'Préstamo parcialmente reembolsable', 'Capital', 'Garantía', 'Compra pública innovadora', 'Premio', 'Incentivo fiscal', 'Bonificación', 'Servicio/asesoramiento', 'Mixto'],
  estado: ['Abierta', 'Prevista', 'Recurrente', 'Permanente', 'Cerrada', 'Desconocido'], benef: ['Pyme', 'Gran empresa', 'Startup', 'Autónomo', 'Centro tecnológico', 'Universidad', 'Administración pública', 'Asociación/clúster', 'Consorcio']
}
const avisos = []
const programas = [], vistos = new Set()
for (const f of ['ue', 'internacional', 'nacional', 'regional']) {
  const file = path.join(process.env.CATALOGO || path.join(ROOT, 'catalogo'), f + '.json'); if (!fs.existsSync(file)) { avisos.push('Falta catalogo/' + f + '.json'); continue }
  let arr; try { arr = JSON.parse(leer(file)) } catch (e) { avisos.push(`catalogo/${f}.json no es JSON válido: ${e.message}`); continue }
  for (const p of arr) {
    if (!p?.id || !p.nombre || vistos.has(p.id)) { avisos.push('Programa omitido o duplicado: ' + (p?.id || '?')); continue }
    vistos.add(p.id)
    const fix = (v, list, d) => list.includes(v) ? v : d
    const q = {
      ...p, ambito: fix(p.ambito, VALID.ambito, f === 'ue' ? 'UE' : f === 'internacional' ? 'Internacional' : f === 'nacional' ? 'Nacional' : 'Regional'),
      instrumento: fix(p.instrumento, VALID.instrumento, 'Mixto'), estado: fix(p.estado, VALID.estado, 'Desconocido'),
      beneficiarios: (p.beneficiarios || []).filter(b => VALID.benef.includes(b)), sectores: (p.sectores || []).filter(s => SECTORES[s]), temas: (p.temas || []).filter(t => TEMAS[t]),
      consorcio: ['No', 'Opcional', 'Obligatorio'].includes(p.consorcio) ? p.consorcio : 'No', trl: Array.isArray(p.trl) && p.trl.length === 2 ? p.trl.map(Number) : null,
      intensidad: p.intensidad || {}, importe: p.importe || {}, fechas: p.fechas || {}, fuentes: p.fuentes || [], verificado: !!p.verificado, catalogo: f
    }
    if (q.ambito === 'Regional' && !CCAA.includes(q.territorio)) { avisos.push(`Territorio no reconocido en ${p.id}: ${p.territorio}`) }
    const t = (q.id + ' ' + q.nombre).toLowerCase()
    q.calc = /perte.*l1|vivienda.*l1|l1.*vivienda/.test(t) ? 'L1' : /perte.*l3|vivienda.*l3/.test(t) ? 'L3' : /ind.?2027|ind 2027/.test(t) && /bal/.test(t) ? 'IND' : null
    programas.push(q)
  }
}
console.log(`  · ${programas.length} programas (${['UE', 'Internacional', 'Nacional', 'Regional'].map(a => a + ' ' + programas.filter(p => p.ambito === a).length).join(', ')}); verificados ${programas.filter(p => p.verificado).length}`)

// ---------- 4. Partners ----------
const partners = []
const P = D4.P
for (const f of D4.fichas) partners.push({
  id: 'f:' + f.id, nombre: f.nombre, tipo: f.rol, territorio: P[f.prov].ca, prov: f.prov, municipio: f.municipio, pais: 'España', origen: 'Corte PERTE',
  texto: [f.componente, f.capacidad, f.caso, f.cliente, f.polo, f.cambio, f.cueva].filter(Boolean).join('. '), evid: f.evid, score: f.score, calidad: f.calidad, pausa: f.pausa ? 'Cautela registral: no se infiere estado vigente' : null,
  url: f.fuentes[0]?.url || null, fuentes: f.fuentes.length, ficha: f.id
})
const terrAtlas = { alsina: 'Cataluña', plastic: 'Cataluña', oadac: 'Illes Balears', 'h-puerto-bcn': 'Cataluña', 'h-deportivos': 'Cataluña', 'h-baleares-infraestructura-plastico': 'Illes Balears', 'h-autopromocion-mallorca': 'Illes Balears', 'h-giorgi-mallorca': 'Illes Balears', 'h-oadac-menorca': 'Illes Balears', 'h-cantabria': 'Cantabria', 'h-promotora': 'Comunitat Valenciana', 'h-alsina': 'Cataluña', 'h-alsina-tags-saas': 'Cataluña', 'h-pp': 'Cataluña' }
const deg = new Map(); for (const e of ORB.edges) { deg.set(e.a, (deg.get(e.a) || 0) + 1); deg.set(e.b, (deg.get(e.b) || 0) + 1) }
const maxDeg = Math.max(...deg.values())
for (const n of ORB.nodes) {
  if (!['Empresa', 'Oportunidad'].includes(n.kind)) continue
  partners.push({
    id: 'a:' + n.id, nombre: n.name, tipo: n.kind === 'Empresa' ? 'Socio actual' : 'Oportunidad', territorio: terrAtlas[n.id] || null, pais: 'España', origen: 'Atlas 04',
    texto: [n.sector, n.note].join('. '), evid: { T: 3, D: 2, S: 1, H: 1, P: 1 }[n.grade] ?? 1, relacion: n.funnel || (n.kind === 'Empresa' ? 4 : null), sector: n.sector, grade: n.grade, atlas: n.id,
    central: Math.sqrt((deg.get(n.id) || 0) / maxDeg)
  })
}
const ecoFile = path.join(process.env.CATALOGO || path.join(ROOT, 'catalogo'), 'ecosistema.json')
if (fs.existsSync(ecoFile)) { try { for (const e of JSON.parse(leer(ecoFile))) partners.push({ id: e.id, nombre: e.nombre, tipo: e.tipo, territorio: CCAA.includes(e.territorio) ? e.territorio : null, pais: e.pais || 'España', municipio: e.municipio, origen: 'Ecosistema', texto: [e.descripcion, (e.capacidades || []).join(', '), e.rolPotencial].join('. '), capacidades: e.capacidades, sectores: e.sectores, temas: e.temas, evid: e.verificado ? 2 : 1, url: e.web, fuentes: (e.fuentes || []).length, verificado: e.verificado, cautelas: e.cautelas, rolPotencial: e.rolPotencial }) } catch (e) { avisos.push('ecosistema.json inválido: ' + e.message) } } else avisos.push('Falta catalogo/ecosistema.json')
for (const r of D4.registros) partners.push({ id: 'r:' + r.u, nombre: r.n, tipo: r.s === 'RII' ? 'Registro RII' : 'Directorio ANDECE', territorio: P[r.p]?.ca || null, prov: r.p, municipio: r.m, pais: 'España', origen: r.s, texto: [r.a, r.c ? 'CNAE ' + r.c : ''].join('. '), evid: 0, url: r.url || r.w })
// centralidad de fichas PERTE: fuentes compartidas
const srcCount = new Map(); for (const f of D4.fichas) for (const s of f.fuentes) srcCount.set(s.url, (srcCount.get(s.url) || 0) + 1)
for (const p of partners) if (p.ficha) { const f = D4.fichas.find(x => x.id === p.ficha); p.central = Math.min(1, f.fuentes.filter(s => srcCount.get(s.url) > 1).length / 4) } else p.central ??= p.origen === 'Ecosistema' ? 0.35 : 0.05
console.log(`  · ${partners.length} partners (${['Corte PERTE', 'Atlas 04', 'Ecosistema', 'RII', 'ANDECE'].map(o => o + ' ' + partners.filter(p => p.origen === o).length).join(', ')})`)

// ---------- 5. Entrenamiento ----------
console.log('▸ Entrenamiento')
const nf = path.join(PROJ, 'evolucion-astra-02', 'fuentes')
const corpusFiles = [...fs.readdirSync(path.join(nf, 'normativa')).filter(f => f.endsWith('.txt')).map(f => path.join(nf, 'normativa', f)), ...['Ley38.txt', 'Ley9.txt', 'IND.pdf.txt', '1572401.pdf.txt'].map(f => path.join(nf, 'revision', f))]
for (const f of corpusFiles) origen.push({ archivo: rel(f), sha256: sha(fs.readFileSync(f)), bytes: fs.statSync(f).size })
const extraTexts = [...ORB.capacidades.lista.map(c => [c.title, c.desc, c.rationale, c.action].join('. ')), ...ORB.nodes.filter(n => n.layer !== 'infra').map(n => n.name + '. ' + n.note), ...PROYECTOS.map(p => p.texto), ...D4.reglas.map(r => r.tema + '. ' + r.detalle)]
const R = entrenar({ programas, partners, capas, proyectos: PROYECTOS, corpusFiles, extraTexts })

// ---------- 6. Escritura ----------
const slimNodes = ORB.nodes.filter(n => n.layer !== 'infra').map(n => ({ id: n.id, name: n.name, label: n.label, kind: n.kind, sector: n.sector, stage: n.stage, grade: n.grade, funnel: n.funnel, layer: n.layer, note: n.note, t0: n.t0 }))
const DATA = {
  meta: { version: 'C06.20261219', corte: '2026-12-19', titulo: 'CUEVA · Motor de ayudas, mercado y alianzas', generado: new Date().toISOString(), origen, avisos },
  programas, partners, proyectos: PROYECTOS,
  capacidades: { lista: ORB.capacidades.lista, capas, fases: ORB.capacidades.fases },
  atlas: { nodes: slimNodes, edges: ORB.edges.filter(e => slimNodes.some(n => n.id === e.a) && slimNodes.some(n => n.id === e.b)).map(e => ({ a: e.a, b: e.b, rel: e.rel, verb: e.verb, grade: e.grade })), grados: ORB.grados, relaciones: ORB.relaciones, meta: ORB.meta },
  etiquetas: ETIQUETAS, mapaPartners: R.mapa, clusters: R.clusters, informe: R.informe
}
const json = JSON.stringify(DATA), huella = sha(json)
fs.writeFileSync(path.join(ROOT, 'app', 'datos.js'), `/* Generado por herramientas/compilar.mjs · huella ${huella} */\nwindow.CUEVA=${json};window.CUEVA.meta.huella='${huella}';\n`)
const mj = JSON.stringify(R.modelo)
fs.writeFileSync(path.join(ROOT, 'app', 'modelo.js'), `/* Modelo entrenado · incrustaciones ${R.modelo.emb.vocab.length}×${R.modelo.emb.k} int8 + red RankNet · huella ${sha(mj)} */\nwindow.CUEVA_MODELO=${mj};\n`)
console.log(`  · datos.js ${(json.length / 1024).toFixed(0)} KB · modelo.js ${(mj.length / 1024).toFixed(0)} KB`)
if (avisos.length) console.log('  ! avisos:', avisos.length, avisos.slice(0, 12))

// ---------- 7. Paquete ----------
if (!process.argv.includes('--solo-datos')) {
  await build({ entryPoints: [path.join(ROOT, 'src', 'main.js')], bundle: true, format: 'iife', target: 'es2020', outfile: path.join(ROOT, 'app', 'plataforma.js'), minify: true, legalComments: 'eof', logLevel: 'warning' })
  const idx = path.join(ROOT, 'index.html')
  let html = fs.readFileSync(idx, 'utf8')
  html = html.replace(/app\/(plataforma\.js|plataforma\.css|datos\.js|modelo\.js|perte\.js)(\?h=[0-9a-f]+)?/g, (m, f) => 'app/' + f + '?h=' + sha(fs.readFileSync(path.join(ROOT, 'app', f))).slice(0, 10))
  fs.writeFileSync(idx, html)
  console.log('▸ Paquete app/plataforma.js', (fs.statSync(path.join(ROOT, 'app', 'plataforma.js')).size / 1024).toFixed(0), 'KB')
}
