// Sala Atlas 3D: provincias extruidas por métrica, fichas como haces, registros muestreados
// dentro del polígono provincial (posición simbólica), arcos hacia el destino logístico.
import { createViewer, THREE, label, techGrid, glow } from './scene.js'
import { themeColors, D, h, esc, num, eur, store, fichaById, parseRings, pointInRing, ringArea, bbox, rng, hashStr, project, ROLE_COLORS, smooth5, clamp } from './util.js'
import { openFicha, tip, fichaRow, gauge } from './ui.js'
import { C, TIPO_COL } from './engine.js'
import { openPartner } from './fichas.js'
const DESTINOS = { 'menorca-ciutadella': { nombre: 'Hub CUEVA · Ciutadella (Menorca)', ll: [40.008, 3.877] } }
// Capital provincial de cada comunidad (para situar entidades con territorio autonómico)
const CAP = { 'Andalucía': '41', 'Aragón': '50', 'Principado de Asturias': '33', 'Illes Balears': '07', 'Canarias': '35', 'Cantabria': '39', 'Castilla y León': '47', 'Castilla-La Mancha': '45', 'Cataluña': '08', 'Comunitat Valenciana': '46', 'Extremadura': '06', 'Galicia': '15', 'Comunidad de Madrid': '28', 'Región de Murcia': '30', 'Navarra': '31', 'País Vasco': '01', 'La Rioja': '26', 'Ceuta': '51', 'Melilla': '52' }
const ITEMS = [...D.fichas.map(f => ({ ...f, kind: 'ficha' })), ...C.partners.filter(p => (p.origen === 'Atlas 04' || p.origen === 'Ecosistema') && CAP[p.territorio]).map(p => ({ id: p.id, nombre: p.nombre, rol: p.tipo, prov: CAP[p.territorio], score: null, pausa: false, calidad: p.origen, componente: (p.texto || '').slice(0, 90), kind: 'partner' }))]
const itemById = new Map(ITEMS.map(x => [x.id, x]))
const openItem = id => itemById.get(id)?.kind === 'partner' ? openPartner(id) : openFicha(id)

const CX = 360, CY = 265
const toW = (x, y) => [x - CX, y - CY] // plano del corte -> mundo (X, Z)

const METRICS = {
  oportunidad: { name: 'Índice de oportunidad', unit: '/100', desc: 'Compuesto editorial: 35 % programas regionales de la comunidad, 25 % fichas industriales, 20 % socios y expedientes del Atlas 04, 20 % registros RII y ANDECE, cada uno normalizado al máximo.' },
  regionales: { name: 'Programas regionales', unit: 'programas', desc: 'Programas autonómicos del catálogo para la comunidad. Valor autonómico: se repite en cada provincia.' },
  socios: { name: 'Socios y ecosistema', unit: 'entidades', desc: 'Entidades del Atlas 04 y del ecosistema de I+D situadas en la capital de su comunidad (posición simbólica).' },
  fichas: { name: 'Fichas de trabajo', unit: 'fichas', desc: 'Fichas de centro, línea, constructora o red técnica (A02 + A03). No son empresas únicas ni un censo.' },
  encaje: { name: 'Mejor encaje', unit: '/100', desc: 'Máxima puntuación del termómetro en la provincia. Puede depender de una sola ficha. No predice concesiones.' },
  rii: { name: 'Inscripciones RII', unit: 'inscr.', desc: 'Selección RII División A (grupo 236 y señales 162/251). 18 territorios. El grupo no determina destino residencial.' },
  andece: { name: 'Directorio ANDECE', unit: 'direcc.', desc: 'Direcciones de empresa ANDECE. Una dirección puede corresponder a una oficina.' },
  dirce: { name: 'Locales DIRCE 16+23+25', unit: 'locales', desc: 'INE DIRCE 82319, unidades locales activas a 1/1/2026, divisiones 16, 23 y 25 (CNAE 2025). Más amplio que la vivienda industrializada.' },
  plan: { name: 'Plan Estatal (convenio)', unit: '€/año', desc: 'Importe anual de los siete convenios revisados. Valor autonómico: se muestra igual en cada provincia y no se reparte.' }
}

function metricValues(metric) {
  const v = {}
  for (const id of Object.keys(D.P)) v[id] = 0
  if (metric === 'fichas') for (const f of D.fichas) v[f.prov]++
  if (metric === 'encaje') for (const f of D.fichas) if (f.score != null) v[f.prov] = Math.max(v[f.prov], f.score)
  if (metric === 'rii' || metric === 'andece') for (const r of D.registros) if (r.s === (metric === 'rii' ? 'RII' : 'ANDECE')) v[r.p]++
  if (metric === 'dirce') for (const p of Object.values(D.P)) v[p.id] = (p.dirce.l16 || 0) + (p.dirce.l23 || 0) + (p.dirce.l25 || 0)
  if (metric === 'plan') for (const p of Object.values(D.P)) v[p.id] = D.plan[p.ca]?.anual || 0
  if (metric === 'regionales') for (const p of Object.values(D.P)) v[p.id] = C.programas.filter(g => g.ambito === 'Regional' && g.territorio === p.ca).length
  if (metric === 'socios') for (const x of ITEMS) if (x.kind === 'partner') v[x.prov] = (v[x.prov] || 0) + 1
  if (metric === 'oportunidad') {
    const parts = ['regionales', 'fichas', 'socios', 'rii'].map(m => metricValues(m)), mx = parts.map(o => Math.max(1, ...Object.values(o))), wts = [0.35, 0.25, 0.2, 0.2]
    const andece = metricValues('andece'), mxa = Math.max(1, ...Object.values(andece))
    for (const id of Object.keys(v)) v[id] = Math.round(100 * (wts[0] * parts[0][id] / mx[0] + wts[1] * parts[1][id] / mx[1] + wts[2] * parts[2][id] / mx[2] + wts[3] * (parts[3][id] / mx[3] * 0.7 + andece[id] / mxa * 0.3)))
  }
  return v
}
const ramp = [[0, [0.04, 0.12, 0.17]], [0.3, [0.03, 0.3, 0.3]], [0.55, [0.05, 0.55, 0.47]], [0.78, [0.1, 0.8, 0.68]], [0.9, [1, 0.78, 0.42]], [1, [1, 0.5, 0.2]]]
function rampColor(t) {
  t = clamp(t, 0, 1); for (let i = 1; i < ramp.length; i++) if (t <= ramp[i][0]) { const [a, ca] = ramp[i - 1], [b, cb] = ramp[i], k = (t - a) / (b - a); return new THREE.Color(...ca.map((c, j) => c + (cb[j] - c) * k)) }
  return new THREE.Color(...ramp.at(-1)[1])
}

export function mountAtlas(stage) {
  const root = h('div', { class: 'full' })
  const host = h('div', { class: 'canvasHost' })
  root.append(host); stage.append(root)
  const TC = themeColors()
  const V = createViewer(host, TC.light ? { bloom: 0.2, bloomThreshold: 0.97, fov: 38, fog: null, bg: TC.bg3d, exposure: 0.92 } : { bloom: 0.75, bloomThreshold: 0.72, fov: 38, fog: 0.0011, bg: TC.bg3d })
  const { scene, camera, controls } = V
  camera.position.set(-190, 640, 860); controls.target.set(-40, 0, 60); scene.environmentIntensity = 0.28
  controls.maxPolarAngle = Math.PI * 0.47; controls.minDistance = 25; controls.maxDistance = 1400
  controls.autoRotateSpeed = 0.35

  // Luz
  scene.add(new THREE.HemisphereLight(0x9fdcff, 0x0a1218, 0.35))
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(-300, 600, 200); scene.add(sun)
  const rim = new THREE.DirectionalLight(0x19d3b5, 0.7); rim.position.set(400, 200, -400); scene.add(rim)

  // Suelo y mar
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ color: TC.sea, roughness: 0.9, metalness: 0.1 }))
  sea.rotation.x = -Math.PI / 2; sea.position.y = -0.6; scene.add(sea)
  const grid = techGrid(2400, 120, 0x19d3b5, 0.07); grid.position.y = -0.5; scene.add(grid)

  // ---------- Provincias ----------
  const provs = {}, provMeshes = []
  for (const p of Object.values(D.P)) {
    const rings = parseRings(p.d)
    const shapes = rings.map(r => new THREE.Shape(r.map(([x, y]) => { const [X, Z] = toW(x, y); return new THREE.Vector2(X, -Z) })))
    const geo = new THREE.ExtrudeGeometry(shapes, { depth: 1, bevelEnabled: false, curveSegments: 1 })
    geo.rotateX(-Math.PI / 2)
    const mat = new THREE.MeshStandardMaterial({ color: 0x123344, roughness: 0.62, metalness: 0.15, emissive: 0x000000 })
    const mesh = new THREE.Mesh(geo, mat); mesh.userData.prov = p.id; mesh.scale.y = 1
    // contorno superior luminoso
    const lineMat = new THREE.LineBasicMaterial({ color: 0x5cf0d8, transparent: true, opacity: 0.55 })
    for (const r of rings) {
      const pts = r.map(([x, y]) => { const [X, Z] = toW(x, y); return new THREE.Vector3(X, 1.001, Z) })
      const ln = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), lineMat); mesh.add(ln)
    }
    scene.add(mesh); provMeshes.push(mesh)
    const big = rings.reduce((a, r) => ringArea(r) > ringArea(a) ? r : a, rings[0])
    const [cxw, czw] = toW(p.x, p.y)
    const lab = label(p.nombre, 'lbl3d'); lab.position.set(cxw, 1, czw); lab.visible = false; scene.add(lab)
    provs[p.id] = { p, mesh, mat, lineMat, rings, big, cur: 1, target: 1, color: new THREE.Color(0x123344), tcolor: new THREE.Color(0x123344), lab, c: [cxw, czw] }
  }

  // ---------- Menorca: municipios ----------
  const menorca = new THREE.Group(); scene.add(menorca)
  for (const m of D.menorca.municipios) for (const r of parseRings(m.d)) {
    const pts = r.map(([x, y]) => { const [X, Z] = toW(x, y); return new THREE.Vector3(X, 0, Z) })
    menorca.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.8 })))
  }

  // ---------- Fichas como haces ----------
  const beams = [], beamGroup = new THREE.Group(); scene.add(beamGroup)
  const byProv = {}
  for (const f of ITEMS) (byProv[f.prov] ||= []).push(f)
  const geoBeam = new THREE.CylinderGeometry(0.85, 0.85, 1, 10, 1, true); geoBeam.translate(0, 0.5, 0)
  const geoHead = new THREE.OctahedronGeometry(2.6, 0)
  const geoRing = new THREE.RingGeometry(3.0, 3.8, 32); geoRing.rotateX(-Math.PI / 2)
  for (const [pid, list] of Object.entries(byProv)) {
    list.sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
    const pr = provs[pid]
    list.forEach((f, i) => {
      const ang = i * 2.39996, rad = i === 0 ? 0 : 5.2 * Math.sqrt(i)
      let x = pr.c[0] + Math.cos(ang) * rad, z = pr.c[1] + Math.sin(ang) * rad
      const col = new THREE.Color(ROLE_COLORS[f.rol] || TIPO_COL[f.rol] || '#8aa0ab')
      const g = new THREE.Group(); g.position.set(x, 1, z); g.userData.ficha = f.id
      const hgt = f.score != null ? 22 + (f.score - 50) * 1.1 : 12
      const beam = new THREE.Mesh(geoBeam, new THREE.MeshBasicMaterial({ color: col.clone().multiplyScalar(1.4), transparent: true, opacity: f.pausa ? 0.25 : 0.75, toneMapped: false }))
      beam.scale.y = hgt
      const head = new THREE.Mesh(geoHead, glow(col, f.score != null ? 2.2 : 1.2)); head.position.y = hgt; head.userData.ficha = f.id
      if (f.score == null) head.scale.setScalar(0.7)
      const ring = new THREE.Mesh(geoRing, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.5, side: THREE.DoubleSide, toneMapped: false })); ring.position.y = 0.05
      g.add(beam, head, ring); beamGroup.add(g)
      beams.push({ f, g, head, beam, ring, hgt, prov: pid, col })
    })
  }

  // ---------- Registros como nube de puntos (muestreo dentro del polígono) ----------
  const regPos = [], regCol = [], regProv = [], regIdx = []
  const cRII = new THREE.Color(0x4aa8ff), cAND = new THREE.Color(0xc38bff)
  D.registros.forEach((r, k) => {
    const pr = provs[r.p]; if (!pr) return
    const R = rng(hashStr(r.u)), [x0, y0, x1, y1] = bbox([pr.big])
    let pt = [pr.p.x, pr.p.y]
    for (let t = 0; t < 40; t++) { const c = [x0 + R() * (x1 - x0), y0 + R() * (y1 - y0)]; if (pointInRing(c, pr.big)) { pt = c; break } }
    const [X, Z] = toW(...pt)
    regPos.push(X, 1.2, Z); const c = r.s === 'RII' ? cRII : cAND; regCol.push(c.r, c.g, c.b); regProv.push(r.p); regIdx.push(k)
  })
  const regGeo = new THREE.BufferGeometry()
  regGeo.setAttribute('position', new THREE.Float32BufferAttribute(regPos, 3))
  regGeo.setAttribute('color', new THREE.Float32BufferAttribute(regCol, 3))
  const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })()
  const regPts = new THREE.Points(regGeo, new THREE.PointsMaterial({ size: 4.2, vertexColors: true, map: dotTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }))
  scene.add(regPts)

  // ---------- Arco logístico y pulso ----------
  const arcGroup = new THREE.Group(); scene.add(arcGroup)
  let arcCurve = null, arcParticles = []
  const pulse = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x19d3b5, transparent: true, opacity: 0, side: THREE.DoubleSide, toneMapped: false }))
  scene.add(pulse); let pulseT = 9
  const destMarker = new THREE.Group(); scene.add(destMarker)
  {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 6, 4), glow('#ff8a3d', 2)); cone.rotation.x = Math.PI; cone.position.y = 10
    const rr = new THREE.Mesh(new THREE.RingGeometry(2.5, 3.2, 40).rotateX(-Math.PI / 2), glow('#ff8a3d', 1.6)); rr.position.y = 0.5
    destMarker.add(cone, rr); destMarker.userData.cone = cone
    const lab = label('Destino', 'lbl3d tag'); lab.position.y = 16; destMarker.add(lab); destMarker.userData.lab = lab
  }

  // ---------- Estado ----------
  const st = { metric: 'oportunidad', prov: null, layers: { fichas: true, registros: true, menorca: true, labels: false }, max: 1 }
  function applyMetric() {
    const vals = metricValues(st.metric), mx = Math.max(...Object.values(vals), 1); st.max = mx; st.vals = vals
    for (const [id, pr] of Object.entries(provs)) {
      const v = vals[id], t = st.metric === 'encaje' ? (v ? (v - 50) / 50 : 0) : Math.sqrt(v / mx)
      pr.target = v ? 2 + 44 * clamp(t, 0.02, 1) : 1
      pr.tcolor = v ? rampColor(t) : new THREE.Color(0x0e2430)
    }
    panelLegend()
  }

  // ---------- Paneles ----------
  const left = h('div', { class: 'float left' }), right = h('div', { class: 'float right' })
  const hud = h('div', { class: 'hud', style: { left: '372px', bottom: '18px' } })
  root.append(left, right, hud)
  const ctrl = h('div', { class: 'phead' })
  const leftBody = h('div', { class: 'pbody' })
  left.append(ctrl, leftBody)
  ctrl.innerHTML = `<div class="eyebrow">Territorio de mercado</div><h2 style="margin:4px 0 10px">Atlas 3D de oportunidades</h2>
   <label class="fld"><span>Altura y color</span><select id="am">${Object.entries(METRICS).map(([k, m]) => `<option value="${k}">${esc(m.name)}</option>`).join('')}</select></label>
   <div class="row wrap" style="margin-top:10px" id="alay">
    <button class="btn sm on" data-l="fichas">Fichas</button><button class="btn sm on" data-l="registros">RII · ANDECE</button><button class="btn sm on" data-l="menorca">Menorca</button><button class="btn sm" data-l="labels">Etiquetas</button>
   </div>
   <div class="row wrap" style="margin-top:8px">
    <button class="btn sm" data-v="es">España</button><button class="btn sm" data-v="bal">Baleares</button><button class="btn sm" data-v="men">Menorca</button><button class="btn sm" data-v="can">Canarias</button><button class="btn sm" data-v="rot">Rotación</button>
   </div>`
  ctrl.querySelector('#am').onchange = e => { st.metric = e.target.value; applyMetric(); renderLeft() }
  ctrl.querySelector('#alay').onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; const k = b.dataset.l; st.layers[k] = !st.layers[k]; b.classList.toggle('on', st.layers[k]); applyLayers() }
  ctrl.addEventListener('click', e => {
    const v = e.target.closest('[data-v]')?.dataset.v; if (!v) return
    if (v === 'es') { selectProv(null); V.flyTo([-190, 640, 860], [-40, 0, 60]) }
    if (v === 'bal') V.flyTo([300, 120, 110], [300, 0, 0])
    if (v === 'men') V.flyTo([352, 34, -3], [351, 0, -24])
    if (v === 'can') V.flyTo([-245, 140, 340], [-245, 0, 215])
    if (v === 'rot') { controls.autoRotate = !controls.autoRotate; e.target.classList.toggle('on', controls.autoRotate) }
  })
  function applyLayers() {
    beamGroup.visible = st.layers.fichas; regPts.visible = st.layers.registros; menorca.visible = st.layers.menorca
    for (const pr of Object.values(provs)) pr.lab.visible = st.layers.labels || pr.p.id === st.prov
  }

  function renderLeft() {
    const m = METRICS[st.metric]
    const list = ITEMS.filter(f => !st.prov || f.prov === st.prov).sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.nombre.localeCompare(b.nombre))
    let head = ''
    if (st.prov) {
      const p = D.P[st.prov], regs = D.registros.filter(r => r.p === st.prov)
      head = `<div class="row spread"><div><div class="eyebrow">${esc(p.ca)}</div><h3>${esc(p.nombre)}</h3></div><button class="btn sm" id="clr">España</button></div>
      <div class="kpis" style="margin:10px 0;grid-template-columns:1fr 1fr 1fr"><div class="kpi"><small>Fichas</small><b>${list.length}</b></div><div class="kpi"><small>RII</small><b>${regs.filter(r => r.s === 'RII').length || '—'}</b></div><div class="kpi"><small>ANDECE</small><b>${regs.filter(r => r.s === 'ANDECE').length || '—'}</b></div></div>
      <p class="small mut">DIRCE 1/1/2026 · div. 16: ${num(p.dirce.l16)} · 23: ${num(p.dirce.l23)} · 25: ${num(p.dirce.l25)}${D.plan[p.ca] ? ` · Convenio Plan Estatal ${esc(p.ca)}: ${eur(D.plan[p.ca].anual)}/año (autonómico)` : ''}</p>`
    } else head = `<p class="small mut">${esc(m.desc)}</p><p class="small">Pulsa una provincia o un haz. ${D.fichas.length} fichas, ${D.registros.length} registros localizados por provincia.</p>`
    leftBody.innerHTML = head + `<div class="sep"></div><h4 style="margin-bottom:6px">${st.prov ? 'Fichas en la provincia' : 'Todas las fichas'} · ${list.length}</h4><div class="flist">${list.slice(0, 120).map(f => fichaRow(f, f.id === store.state.ficha)).join('')}</div>`
    leftBody.querySelector('#clr')?.addEventListener('click', () => { selectProv(null); V.flyTo([-190, 640, 860], [-40, 0, 60]) })
  }
  leftBody.addEventListener('click', e => { const it = e.target.closest('.fi'); if (it) { selectFicha(it.dataset.id, true); openItem(it.dataset.id) } })

  function panelLegend() {
    const m = METRICS[st.metric], vals = Object.entries(st.vals || {}).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])
    const fmt = v => st.metric === 'plan' ? eur(v) : num(v)
    const caSeen = new Set()
    const top = (st.metric === 'plan' ? vals.filter(([id]) => { const ca = D.P[id].ca; if (caSeen.has(ca)) return false; caSeen.add(ca); return true }) : vals).slice(0, 12)
    right.innerHTML = `<div class="phead"><div class="eyebrow">Métrica activa</div><h3 style="margin-top:4px">${esc(m.name)}</h3><div class="ramp" style="margin:10px 0 4px"></div><div class="row spread tiny dim"><span>bajo</span><span>${st.metric === 'encaje' ? '100' : 'máximo ' + fmt(st.max)}</span></div></div>
    <div class="pbody"><h4>${st.metric === 'plan' ? 'Comunidades con convenio' : 'Ranking territorial'}</h4>
    ${top.map(([id, v], i) => `<div class="row spread small" style="padding:5px 0;border-bottom:1px solid var(--line);cursor:pointer" data-p="${id}"><span><span class="dim mono">${String(i + 1).padStart(2, '0')}</span> ${esc(st.metric === 'plan' ? D.P[id].ca : D.P[id].nombre)}</span><b class="mono">${fmt(v)}</b></div>`).join('')}
    <div class="sep"></div><h4>Leyenda de haces</h4><div class="legend" style="margin-top:8px">${Object.entries(ROLE_COLORS).map(([k, c]) => `<span><i class="dot" style="background:${c}"></i>${esc(k)}</span>`).join('')}</div>
    <p class="tiny mut" style="margin-top:8px">Altura del haz: termómetro (si existe). Puntos azules RII y violetas ANDECE: posición simbólica muestreada dentro del polígono provincial; no son coordenadas de establecimiento.</p>
    <div class="sep"></div><h4>Conexión con el hub</h4><p class="small mut">Arco hacia: <b class="acc2">${esc(DESTINOS[store.state.destino]?.nombre || '')}</b>. Selecciona una entidad para trazar su conexión con el hub de Menorca.</p>
    <div class="note">${esc(m.desc)}</div></div>`
    right.querySelectorAll('[data-p]').forEach(el => el.onclick = () => selectProv(el.dataset.p, true))
  }

  function selectProv(id, fly) {
    st.prov = id
    for (const pr of Object.values(provs)) { pr.mat.emissive.set(pr.p.id === id ? 0x0b4a42 : 0x000000); pr.lineMat.color.set(pr.p.id === id ? 0xffffff : 0x5cf0d8) }
    applyLayers(); renderLeft()
    if (id) {
      const pr = provs[id]; pulse.position.set(pr.c[0], 0.2, pr.c[1]); pulseT = 0
      if (fly) { const [x, z] = pr.c; V.flyTo([x - 40, 150, z + 140], [x, 0, z]) }
    }
  }
  function selectFicha(id, fly) {
    store.set({ ficha: id })
    const b = beams.find(x => x.f.id === id); if (!b) return
    if (fly) { const d = DESTINOS[store.state.destino], [dx, dy] = d ? project(d.ll) : [b.g.position.x + CX, b.g.position.z + CY], [X, Z] = toW(dx, dy), mx = (b.g.position.x + X) / 2, mz = (b.g.position.z + Z) / 2, span = Math.max(120, Math.hypot(X - b.g.position.x, Z - b.g.position.z)); V.flyTo([mx - span * 0.35, span * 0.95, mz + span * 1.05], [mx, 0, mz]) }
    drawArc()
  }

  function drawArc() {
    arcGroup.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.() }); arcGroup.clear(); arcParticles = []; arcCurve = null
    const dest = DESTINOS[store.state.destino]
    if (dest) {
      const [dx, dy] = project(dest.ll), [X, Z] = toW(dx, dy)
      destMarker.position.set(X, 0, Z); destMarker.userData.lab.element.textContent = 'Destino · ' + dest.nombre
    }
    const b = beams.find(x => x.f.id === store.state.ficha); if (!b || !dest) return
    const a = b.g.position.clone(); a.y = b.g.position.y + b.hgt
    const e = destMarker.position.clone(); e.y = 6
    const d = a.distanceTo(e), mid = a.clone().add(e).multiplyScalar(0.5); mid.y = Math.max(a.y, e.y) + d * 0.35
    arcCurve = new THREE.QuadraticBezierCurve3(a, mid, e)
    const tube = new THREE.Mesh(new THREE.TubeGeometry(arcCurve, 80, 0.35, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff8a3d').multiplyScalar(1.6), transparent: true, opacity: 0.55, toneMapped: false }))
    arcGroup.add(tube)
    for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), glow('#ffd27a', 2.5)); s.userData.t = i / 7; arcGroup.add(s); arcParticles.push(s) }
    for (const x of beams) { const on = x === b; x.ring.scale.setScalar(on ? 2.2 : 1); x.head.scale.setScalar(on ? 1.9 : (x.f.score != null ? 1 : 0.7)) }
  }

  // ---------- Interacción ----------
  V.dom.addEventListener('pointermove', e => {
    const hit = V.pick(e, [...beams.map(b => b.head), ...provMeshes])
    if (!hit) { tip(null); V.dom.style.cursor = ''; return }
    V.dom.style.cursor = 'pointer'
    const fid = hit.object.userData.ficha
    if (fid) { const f = itemById.get(fid); tip(`<b>${esc(f.nombre)}</b>${esc(f.rol)} · ${esc(D.P[f.prov].nombre)}<br>${f.score != null ? 'Termómetro ' + f.score + '/100 · ' : ''}${esc(f.calidad)}<br><span class="mut">${esc(f.componente || '')}</span>`, e) }
    else { const id = hit.object.userData.prov, p = D.P[id]; tip(`<b>${esc(p.nombre)}</b>${esc(p.ca)}<br>${esc(METRICS[st.metric].name)}: <b style="display:inline">${st.metric === 'plan' ? eur(st.vals[id]) : num(st.vals[id])}</b><br><span class="mut">${(byProv[id] || []).length} fichas</span>`, e) }
  })
  V.dom.addEventListener('pointerleave', () => tip(null))
  V.dom.addEventListener('click', e => {
    if (!V.isClick(e)) return
    const hit = V.pick(e, [...beams.map(b => b.head), ...provMeshes])
    if (!hit) return
    const fid = hit.object.userData.ficha
    if (fid) { selectFicha(fid); openItem(fid) } else selectProv(hit.object.userData.prov, true)
  })

  // ---------- Bucle ----------
  let anim = true, needArc = false
  V.onFrame((dt, t) => {
    let moving = false
    for (const pr of Object.values(provs)) {
      const d = pr.target - pr.cur
      if (Math.abs(d) > 0.01) { pr.cur += d * Math.min(1, dt * 4); moving = true } else pr.cur = pr.target
      pr.mesh.scale.y = pr.cur
      pr.color.lerp(pr.tcolor, Math.min(1, dt * 4)); pr.mat.color.copy(pr.color)
      pr.lab.position.y = pr.cur + 3
    }
    for (const b of beams) {
      b.g.position.y = provs[b.prov].cur
      b.head.rotation.y += dt * 1.2
      if (b.f.id === store.state.ficha) b.ring.material.opacity = 0.4 + 0.4 * Math.sin(t * 5)
    }
    if (moving || anim) {
      const pos = regGeo.attributes.position
      for (let i = 0; i < regProv.length; i++) pos.array[i * 3 + 1] = provs[regProv[i]].cur + 1.2
      pos.needsUpdate = true; anim = moving
      menorca.position.y = provs['07'].cur + 0.4
      if (store.state.ficha) needArc = true
    }
    if (needArc && !anim) { needArc = false; drawArc() }
    if (arcCurve) for (const s of arcParticles) { s.userData.t = (s.userData.t + dt * 0.18) % 1; s.position.copy(arcCurve.getPoint(s.userData.t)) }
    destMarker.userData.cone.position.y = 10 + Math.sin(t * 3) * 1.5
    if (pulseT < 2.4) { pulseT += dt; const k = pulseT / 2.4; pulse.scale.setScalar(4 + k * 60); pulse.material.opacity = (1 - k) * 0.8 } else pulse.material.opacity = 0
  })

  hud.innerHTML = 'Arrastrar: orbitar · Rueda: zoom · Clic derecho: desplazar · <b>Cartografía AU IGN CC BY 4.0, simplificada; Canarias desplazada y a otra escala.</b>'
  const off = store.on((s, patch) => {
    if ('prov' in patch && patch.prov) selectProv(patch.prov, true)
    if ('destino' in patch) { drawArc(); panelLegend() }
    if ('ficha' in patch) drawArc()
  })
  applyMetric(); applyLayers(); renderLeft(); drawArc()
  if (store.state.ficha) selectFicha(store.state.ficha, true)
  return () => { off(); V.dispose(); tip(null) }
}
