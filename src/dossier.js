// Dossieres imprimibles (Imprimir → Guardar como PDF) de proyecto y de programa.
import { $, esc, eur } from './util.js'
import { C, PROG, PROY, engine, intensidadTxt, sectorName, temaName, CAPA_CORTA } from './engine.js'
import { buildConsortium } from './ia/partners.js'
import { cuevaMark } from './marca.js'

const cab = (tipo, titulo) => `<div style="display:flex;align-items:center;gap:14px;color:#1b2951">${cuevaMark({ size: 54 })}<div><div style="font:600 9pt monospace;letter-spacing:.14em;color:#0b6b5a">CUEVA · MOTOR DE AYUDAS · ${esc(tipo)}</div><h1 style="margin:4px 0 0">${esc(titulo)}</h1></div></div>
  <p class="pmeta">Generado el ${new Date().toLocaleString('es-ES')} · datos ${esc(C.meta.version)} · huella ${esc(C.meta.huella.slice(0, 16))}… · documento de trabajo interno</p>`
const fecha = p => p.fechas?.cierre ? new Date(p.fechas.cierre).toLocaleDateString('es-ES') : (p.fechas?.texto ? String(p.fechas.texto).slice(0, 60) : '—')
const pie = `<h2>Límites</h2><p class="pmeta">Ordenación orientativa del motor de EDRO / CUEVA; no acredita elegibilidad ni derecho a ayuda. Las bases y la convocatoria vigente prevalecen. Presupuestos, TRL y titulares de los proyectos son hipótesis de trabajo. No se ha contactado a las entidades citadas.</p>`
function imprimir(html) {
  const el = $('#print'); el.innerHTML = html
  const done = () => { el.innerHTML = ''; removeEventListener('afterprint', done) }
  addEventListener('afterprint', done)
  setTimeout(() => window.print(), 60)
}
export function dossierProyecto(id) {
  const pr = PROY.get(id); if (!pr) return
  const M = engine(), rows = M.ayudas(pr).rows.filter(r => !r.cribado.length).slice(0, 12)
  const pts = M.partnersFor({ profile: pr, capas: pr.capas, roles: pr.roles, territorio: pr.territorio }).filter(x => !['Registro RII', 'Directorio ANDECE'].includes(x.p.tipo))
  const cons = buildConsortium(pts.slice(0, 220), pr.roles.length ? pr.roles : ['Cliente piloto', 'Centro de I+D'], { maxPerTerritorio: 2 })
  imprimir(cab('DOSSIER DE PROYECTO', pr.nombre) + `<p>${esc(pr.texto)}</p>
  <table><tr><th>Marca</th><td>${esc(pr.marca)}</td><th>Titular sugerido</th><td>${esc(pr.titular)}</td></tr><tr><th>Beneficiario</th><td>${esc(pr.tipo)}</td><th>Territorio</th><td>${esc(pr.territorio || 'por definir')}</td></tr><tr><th>TRL</th><td>${pr.trl}</td><th>Presupuesto (hipótesis)</th><td>${eur(pr.presupuesto)}</td></tr><tr><th>Sectores</th><td>${esc(pr.sectores.map(sectorName).join(', '))}</td><th>Capas CUEVA OS</th><td>${esc(pr.capas.map(i => CAPA_CORTA[i]).join(', '))}</td></tr></table>
  <h2>Ayudas mejor situadas</h2><table><tr><th>#</th><th>Programa</th><th>Ámbito</th><th>Instrumento</th><th>Intensidad e importe</th><th>Cierre</th><th>Estado</th></tr>${rows.map((r, i) => `<tr><td>${i + 1}</td><td><b>${esc(r.p.nombre)}</b><br><span class="pmeta">${esc(r.p.organismo || '')}${r.p.url ? ` · <a href="${esc(r.p.url)}">${esc(r.p.url.slice(0, 70))}</a>` : ''}</span></td><td>${esc(r.p.ambito)}${r.p.ambito === 'Regional' ? ' · ' + esc(r.p.territorio) : ''}</td><td>${esc(r.p.instrumento)}</td><td>${esc(intensidadTxt(r.p))}</td><td>${esc(fecha(r.p))}</td><td>${esc(r.p.estado)}${r.p.verificado ? ' ✓' : ''}</td></tr>`).join('')}</table>
  <h2>Consorcio propuesto</h2><table><tr><th>Plaza</th><th>Entidad</th><th>Tipo</th><th>Territorio</th></tr>${(pr.roles.length ? pr.roles : ['Cliente piloto', 'Centro de I+D']).map((s, i) => { const c = cons.pick[i]; return `<tr><td>${esc(s)}</td><td>${c ? esc(c.p.nombre) : 'Sin candidato'}</td><td>${esc(c?.p.tipo || '')}</td><td>${esc(c?.p.territorio || c?.p.pais || '')}</td></tr>` }).join('')}</table>
  <h2>Otros socios candidatos</h2><table><tr><th>Entidad</th><th>Tipo</th><th>Territorio</th><th>Origen</th></tr>${pts.slice(0, 10).map(x => `<tr><td>${esc(x.p.nombre)}</td><td>${esc(x.p.tipo)}</td><td>${esc(x.p.territorio || x.p.pais || '')}</td><td>${esc(x.p.origen)}</td></tr>`).join('')}</table>` + pie)
}
export function dossierPrograma(id) {
  const p = PROG.get(id); if (!p) return
  imprimir(cab('FICHA DE PROGRAMA', p.nombre) + `<p>${esc(p.descripcion || '')}</p>
  <table><tr><th>Organismo</th><td>${esc(p.organismo || '')}</td><th>Ámbito</th><td>${esc(p.ambito)} · ${esc(p.territorio)}</td></tr><tr><th>Instrumento</th><td>${esc(p.instrumento)}</td><th>Estado</th><td>${esc(p.estado)}${p.verificado ? ' · verificado en fuente oficial' : ' · pendiente de verificar'}</td></tr><tr><th>Intensidad e importe</th><td>${esc(intensidadTxt(p))}</td><th>Cierre</th><td>${esc(fecha(p))}</td></tr><tr><th>Beneficiarios</th><td>${esc((p.beneficiarios || []).join(', '))}</td><th>Consorcio</th><td>${esc(p.consorcio)}${p.consorcioDetalle ? ' · ' + esc(p.consorcioDetalle) : ''}</td></tr><tr><th>Sectores</th><td>${esc((p.sectores || []).map(sectorName).join(', '))}</td><th>Temas</th><td>${esc((p.temas || []).map(temaName).join(', '))}</td></tr></table>
  ${(p.requisitos || []).length ? `<h2>Requisitos clave</h2><ul>${p.requisitos.map(r => `<li>${esc(r)}</li>`).join('')}</ul>` : ''}
  ${p.encajeCueva ? `<h2>Hipótesis de encaje CUEVA</h2><p>${esc(p.encajeCueva)}</p>` : ''}${p.cautelas ? `<h2>Cautelas</h2><p>${esc(p.cautelas)}</p>` : ''}
  <h2>Fuentes</h2><ul>${(p.fuentes || []).map(s => `<li>${esc(s.titulo || '')} — ${esc(s.dato || '')} <span class="pmeta">(${esc(s.consultado || '')}) ${s.url ? `<a href="${esc(s.url)}">${esc(s.url)}</a>` : ''}</span></li>`).join('')}</ul>` + pie)
}
