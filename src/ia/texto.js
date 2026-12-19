// Núcleo lingüístico compartido por el entrenamiento (Node) y la inferencia (navegador):
// normalización, tokenización, lematización ligera ES/EN, ontología de conceptos y expansión.

export const norm = s => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

const STOP = new Set(('a al algo algun alguna algunas alguno algunos ante antes aqui asi aun bajo bien cada como con contra cual cuales cuando de del desde donde dos el ella ellas ello ellos en entre era eran es esa esas ese eso esos esta estas este esto estos fue fueron ha han hasta hay la las le les lo los mas me mi mis muy nada ni no nos nuestra nuestro o otra otras otro otros para pero poco por porque que quien se ser si sin sino sobre su sus tal tambien tan tanto te ti tiene tienen todo todos tras tu un una uno unos unas y ya yo sera seran sea sean puede pueden debe deben cuya cuyo segun mediante cual dicha dicho dichos dichas asimismo siendo sido haber hacer hace cuyas cuyos estar esten esta este misma mismo vez veces parte partes forma caso casos tipo tipos ' +
  'the of and to in for on with by from at as is are be or an this that these those it its which into their our we can will may must not via per under over all any each other such than also within between more most new').split(' '))

const SUF = ['izaciones', 'izacion', 'aciones', 'iciones', 'amientos', 'imientos', 'amiento', 'imiento', 'idades', 'mente', 'ciones', 'siones', 'idad', 'cion', 'sion', 'ables', 'ibles', 'able', 'ible', 'istas', 'ista', 'ismos', 'ismo', 'adoras', 'adores', 'adora', 'ador', 'ados', 'adas', 'idos', 'idas', 'ado', 'ada', 'ido', 'ida', 'ales', 'ings', 'ing', 'ies', 'ed', 'es', 'os', 'as', 's', 'o', 'a', 'e']
const stemCache = new Map()
export function stem(w) {
  let s = stemCache.get(w); if (s) return s
  s = w
  if (w.length > 4 && !/\d/.test(w)) for (const x of SUF) if (w.endsWith(x) && w.length - x.length >= 4) { s = w.slice(0, -x.length); break }
  stemCache.set(w, s); return s
}
export function tokens(text, { keepStop = false } = {}) {
  const out = []
  for (const m of norm(text).replace(/https?:\/\/\S+|www\.\S+|\S+@\S+/g, ' ').matchAll(/[a-z0-9]+(?:\+[a-z0-9]+)*(?:\.\d+)?/g)) {
    const w = m[0]
    if (w.length < 2 && !/\d/.test(w)) continue
    if (!keepStop && STOP.has(w)) continue
    out.push(stem(w))
  }
  return out
}

// ---------- Ontología de conceptos (bilingüe) ----------
export const CONCEPTOS = {
  trazabilidad: ['Trazabilidad', 'trazabilidad, traceability, rastreo, seguimiento de activos, tracking, trace, cadena de custodia, custodia, genealogia, historial de producto, track and trace'],
  identificacion: ['Identificación RFID/NFC/QR', 'rfid, nfc, qr, etiqueta, etiquetado, tag, tags, epc, uhf, serializacion, identificador, identidad de activo, gs1, lector, lectores, codigo unico'],
  iot: ['IoT y dispositivos de borde', 'iot, internet de las cosas, sensor, sensores, edge, computacion en el borde, dispositivo, dispositivos conectados, ciberfisico, cyber physical, telemetria, wearable, neurona'],
  gemelo: ['Gemelo digital y BIM', 'gemelo digital, digital twin, gemelos, twin, bim, modelo digital, modelado de informacion, realidad aumentada, simulacion'],
  ia: ['IA y datos', 'inteligencia artificial, ia, artificial intelligence, aprendizaje automatico, machine learning, datos, data, analitica, algoritmo, big data, espacio de datos, data space, data spaces, modelo de lenguaje'],
  dpp: ['Pasaporte digital de producto', 'pasaporte digital, pasaporte digital de producto, digital product passport, dpp, ecodiseno, ecodesign, espr, pasaporte de materiales, carpeta madre'],
  circular: ['Economía circular', 'economia circular, circular economy, circularidad, reciclaje, reciclado, reutilizacion, reuse, recycling, residuos, waste, segunda vida, desmontaje, desmontable, valorizacion, upcycling, prevencion de residuos'],
  plastico: ['Plásticos y polímeros', 'plastico, plasticos, plastic, polimero, polimeros, plastico reciclado, encofrado de plastico'],
  construccion_ind: ['Construcción industrializada', 'construccion industrializada, industrializada, industrializacion de la construccion, prefabricado, prefabricacion, prefabricados, modular, modulos, offsite, off site, industrialised construction, volumetrico, panel, paneles, hormigon prefabricado, precast, encofrado, encofrados'],
  vivienda: ['Vivienda', 'vivienda, viviendas, housing, residencial, alquiler asequible, vivienda asequible, hogar, parque de vivienda, promocion de vivienda'],
  edificacion: ['Edificación y obra', 'edificacion, edificio, edificios, building, buildings, construccion, obra, obras, built environment, rehabilitacion, renovation, renovacion, sector de la construccion, entorno construido'],
  energia: ['Energía y descarbonización', 'eficiencia energetica, energia, energy, renovable, renovables, fotovoltaica, descarbonizacion, decarbonisation, emisiones, clima, climate, neutralidad climatica, huella de carbono, carbon'],
  industria40: ['Industria 4.0 y digitalización', 'industria 4.0, industry 4.0, industria conectada, digitalizacion, digitalisation, transformacion digital, manufactura avanzada, advanced manufacturing, automatizacion, robotica, mes, erp, fabricacion inteligente, smart manufacturing'],
  puertos: ['Puertos', 'puerto, puertos, port, ports, portuaria, portuario, maritimo, nautico, puerto deportivo, amarres, autoridad portuaria'],
  logistica: ['Logística', 'logistica, logistics, transporte, cadena de suministro, supply chain, almacen, almacenes, warehouse, expedicion, flota, distribucion'],
  ciudad: ['Ciudad y administración', 'ciudad, ciudades, city, cities, smart city, ciudad inteligente, municipio, municipios, ayuntamiento, ayuntamientos, urbano, urbana, urban, administracion publica, entidades locales, mantenimiento municipal'],
  agro: ['Agroalimentario y ganadería', 'agroalimentario, agroalimentaria, agrifood, ganaderia, ganado, livestock, agricultura, agricola, vino, wine, bodega, alimentacion, food, rural, explotaciones agrarias'],
  salud: ['Salud', 'salud, health, sanitario, sanitaria, medico, hospital, hospitales'],
  id: ['I+D+i', 'investigacion, desarrollo, i+d, i+d+i, research, innovacion, innovation, innovador, tecnologia, tecnologico, experimental, prototipo, demostracion, demonstration, trl, desarrollo experimental, investigacion industrial'],
  validacion: ['Validación y ensayo', 'validacion, ensayo, ensayos, certificacion, evaluacion tecnica, homologacion, testing, test, dit, dau, conformidad, piloto, pruebas, banco de pruebas, testbed'],
  emprendimiento: ['Emprendimiento y startups', 'startup, startups, emprendedor, emprendedores, emprendimiento, empresa emergente, empresas emergentes, nueva empresa, spin off, aceleracion, aceleradora, incubadora, scaleup, scale up'],
  capital: ['Capital y financiación', 'capital, inversion, equity, prestamo, prestamos, loan, financiacion, venture, deuda, participativo, garantia, garantias, fondo de fondos, coinversion'],
  internacional: ['Internacionalización', 'internacionalizacion, exportacion, export, internacional, mercado exterior, mercados exteriores, latinoamerica, america latina, bilateral, cooperacion internacional, global'],
  pyme: ['Pyme', 'pyme, pymes, sme, smes, pequena y mediana empresa, pequenas y medianas empresas, microempresa, microempresas, autonomo, autonomos'],
  consorcio: ['Consorcio y cooperación', 'consorcio, consortium, cooperacion, colaboracion, colaborativo, partenariado, socios, transnacional, multisocio, agrupacion'],
  formacion: ['Talento y formación', 'formacion, talento, training, empleo, capacidades digitales, skills, doctorado, doctorados, investigadores, contratacion de personal'],
  compra_publica: ['Compra pública', 'compra publica, compra publica de innovacion, contratacion publica, procurement, public procurement, licitacion, licitaciones, cpi, precomercial'],
  ciberseguridad: ['Ciberseguridad', 'ciberseguridad, cybersecurity, seguridad de la informacion, ciberresiliencia'],
  materiales: ['Materiales', 'materiales, material, piedra, piedra natural, madera, timber, clt, acero, hormigon, materias primas, raw materials, aridos'],
  funeraria: ['Arquitectura funeraria', 'funerario, funeraria, cementerio, cementerios, nicho, nichos'],
  islas: ['Territorio insular', 'insular, islas, isla, baleares, balears, menorca, mallorca, canarias, ultraperiferica, ultraperifericas'],
  bauhaus: ['New European Bauhaus y diseño', 'new european bauhaus, bauhaus, diseno, belleza, inclusion, calidad arquitectonica'],
  turismo: ['Turismo', 'turismo, turistico, turistica, tourism, hosteleria, destino turistico'],
  infra: ['Infraestructuras', 'infraestructura, infraestructuras, infrastructure, obra civil, carreteras, ferrocarril, mantenimiento de infraestructuras'],
  sostenibilidad: ['Sostenibilidad', 'sostenibilidad, sostenible, sustainability, sustainable, medio ambiente, ambiental, verde, green, transicion ecologica, esg'],
  mineria: ['Minería y canteras', 'mineria, minera, cantera, canteras, mining, extraccion'],
  agua: ['Agua', 'agua, water, abastecimiento, saneamiento, fugas, hidrico'],
  movilidad: ['Movilidad', 'movilidad, mobility, vehiculo, vehiculos, transporte urbano, flota de vehiculos'],
  defensa_emerg: ['Emergencias y seguridad', 'emergencias, emergencia, proteccion civil, seguridad laboral, prevencion de riesgos, sos, rescate']
}
// Compilación de frases a secuencias lematizadas
const PHRASES = []
for (const [id, [, list]] of Object.entries(CONCEPTOS)) for (const p of list.split(',').map(x => x.trim()).filter(Boolean)) { const t = tokens(p, { keepStop: false }); if (t.length) PHRASES.push({ id, t }) }
PHRASES.sort((a, b) => b.t.length - a.t.length)
const byFirst = new Map(); for (const p of PHRASES) { if (!byFirst.has(p.t[0])) byFirst.set(p.t[0], []); byFirst.get(p.t[0]).push(p) }

// Conceptos presentes en un texto (con frecuencia)
export function conceptos(text, toks) {
  const t = toks || tokens(text), found = new Map()
  for (let i = 0; i < t.length; i++) {
    const cands = byFirst.get(t[i]); if (!cands) continue
    for (const p of cands) { let ok = true; for (let k = 1; k < p.t.length; k++) if (t[i + k] !== p.t[k]) { ok = false; break } if (ok) { found.set(p.id, (found.get(p.id) || 0) + 1); break } }
  }
  return found
}
// Expansión de consulta: añade los términos canónicos de cada concepto detectado (peso reducido en BM25)
export function expand(text) {
  const t = tokens(text), c = conceptos(text, t), extra = []
  for (const id of c.keys()) for (const p of PHRASES) if (p.id === id) extra.push(...p.t)
  return { tokens: t, conceptos: c, extra: [...new Set(extra)].filter(x => !t.includes(x)) }
}

// Sectores y temas controlados del catálogo ↔ conceptos
export const SECTORES = {
  'construccion-industrializada': ['Construcción industrializada', ['construccion_ind', 'edificacion']],
  'vivienda': ['Vivienda', ['vivienda']],
  'edificacion-rehabilitacion': ['Edificación y rehabilitación', ['edificacion', 'energia']],
  'infraestructuras': ['Infraestructuras', ['infra']],
  'puertos-logistica': ['Puertos y logística', ['puertos', 'logistica']],
  'ciudad-administracion': ['Ciudad y administración', ['ciudad', 'compra_publica']],
  'economia-circular': ['Economía circular', ['circular', 'dpp']],
  'materiales-plasticos': ['Materiales y plásticos', ['plastico', 'materiales']],
  'agroalimentario-ganaderia': ['Agroalimentario y ganadería', ['agro']],
  'energia': ['Energía', ['energia']],
  'industria-manufactura': ['Industria y manufactura', ['industria40']],
  'tic-software': ['TIC y software', ['ia', 'iot', 'ciberseguridad']],
  'salud': ['Salud', ['salud']],
  'turismo': ['Turismo', ['turismo']],
  'transversal': ['Transversal', []]
}
export const TEMAS = {
  'trazabilidad': ['Trazabilidad', 'trazabilidad'], 'iot-rfid': ['IoT y RFID', 'identificacion'], 'gemelo-digital': ['Gemelo digital', 'gemelo'], 'ia-datos': ['IA y datos', 'ia'],
  'pasaporte-digital-producto': ['Pasaporte digital de producto', 'dpp'], 'industria-4.0': ['Industria 4.0', 'industria40'], 'digitalizacion-pyme': ['Digitalización pyme', 'industria40'],
  'economia-circular': ['Economía circular', 'circular'], 'descarbonizacion': ['Descarbonización', 'energia'], 'eficiencia-energetica': ['Eficiencia energética', 'energia'], 'i+d': ['I+D', 'id'],
  'innovacion': ['Innovación', 'id'], 'validacion-producto': ['Validación de producto', 'validacion'], 'internacionalizacion': ['Internacionalización', 'internacional'], 'emprendimiento': ['Emprendimiento', 'emprendimiento'],
  'capital-crecimiento': ['Capital y crecimiento', 'capital'], 'formacion-talento': ['Talento', 'formacion'], 'compra-publica-innovadora': ['Compra pública innovadora', 'compra_publica'], 'ciberseguridad': ['Ciberseguridad', 'ciberseguridad'],
  'sostenibilidad': ['Sostenibilidad', 'sostenibilidad'], 'vivienda-asequible': ['Vivienda asequible', 'vivienda'], 'smart-city': ['Smart city', 'ciudad'], 'logistica': ['Logística', 'logistica']
}
export const CCAA = ['Andalucía', 'Aragón', 'Principado de Asturias', 'Illes Balears', 'Canarias', 'Cantabria', 'Castilla y León', 'Castilla-La Mancha', 'Cataluña', 'Comunitat Valenciana', 'Extremadura', 'Galicia', 'Comunidad de Madrid', 'Región de Murcia', 'Navarra', 'País Vasco', 'La Rioja', 'Ceuta', 'Melilla']
