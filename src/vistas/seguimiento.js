// Sala Seguimiento: tablero de solicitudes por estado, plazos y exportación.
import { h, esc, store, download } from '../util.js'
import { abiertaAun, C, PROG, ambitoPill, cierre, intensidadTxt } from '../engine.js'
import * as S from '../seguimiento.js'
import { openPrograma } from '../fichas.js'
import { toast } from '../ui.js'

export function mountSeguimiento(stage) {
  const page = h('div', { class: 'page grid-bg' }); stage.append(page)
  const render = () => {
    const all = Object.entries(S.load()).filter(([id]) => PROG.has(id))
    const prox = all.map(([id, v]) => ({ p: PROG.get(id), v })).filter(x => abiertaAun(x.p) && !['Descartada', 'Concedida', 'Presentada'].includes(x.v.estado)).sort((a, b) => a.p.fechas.cierre.localeCompare(b.p.fechas.cierre))
    page.innerHTML = `<div class="row spread wrap"><div><div class="eyebrow">Seguimiento de solicitudes · guardado solo en este navegador</div><h1 style="margin:6px 0 14px">Pipeline de ayudas</h1></div>
      <div class="row"><button class="btn" id="sexp" ${all.length ? '' : 'disabled'}>Exportar JSON</button><label class="btn" style="position:relative;overflow:hidden">Importar JSON<input type="file" accept="application/json,.json" id="simp" style="position:absolute;inset:0;opacity:0;cursor:pointer"></label></div></div>
      ${all.length ? '' : `<div class="card"><h3>Aún no sigues ninguna ayuda</h3><p class="small mut">En el buscador o en la ficha de un programa pulsa <b>Seguir</b> para añadirlo aquí. El estado y las notas se guardan en este navegador; usa Exportar para compartirlos o llevarlos a otro equipo.</p><a class="btn pri" href="#ayudas">Ir al buscador</a></div>`}
      ${prox.length ? `<div class="card hi" style="margin-bottom:14px"><h3>Próximos cierres de lo que sigues</h3>${prox.slice(0, 6).map(x => `<div class="row spread small" style="padding:4px 0;border-bottom:1px solid var(--line)"><a href="#" data-o="${esc(x.p.id)}">${esc(x.p.nombre)}</a><span>${esc(x.v.estado)} · ${cierre(x.p)}</span></div>`).join('')}</div>` : ''}
      <div class="kanban">${S.ESTADOS.map(e => { const L = all.filter(([, v]) => v.estado === e); return `<div class="kcol" data-col="${e}"><div class="row spread"><h4>${e}</h4><span class="mono small">${L.length}</span></div>${L.map(([id, v]) => { const p = PROG.get(id); return `<div class="kcard" draggable="true" data-id="${esc(id)}"><b>${esc(p.nombre)}</b><div class="tiny mut">${ambitoPill(p.ambito)} ${esc(intensidadTxt(p))}</div><div class="tiny" style="margin-top:4px">Cierre: ${cierre(p)}</div>
        <label class="fld" style="margin-top:6px"><span>Proyecto</span><select data-pr="${esc(id)}"><option value="">—</option>${C.proyectos.map(x => `<option value="${x.id}" ${x.id === v.proyecto ? 'selected' : ''}>${esc(x.nombre.slice(0, 48))}</option>`).join('')}</select></label>
        <textarea data-n="${esc(id)}" rows="2" placeholder="Nota interna (sin datos personales)" style="width:100%;margin-top:6px">${esc(v.nota || '')}</textarea>
        <div class="row spread" style="margin-top:6px"><select data-e="${esc(id)}">${S.ESTADOS.map(x => `<option ${x === v.estado ? 'selected' : ''}>${x}</option>`).join('')}</select><button class="btn sm ghost" data-o="${esc(id)}">Ficha</button><button class="btn sm ghost" data-del="${esc(id)}" aria-label="Quitar del seguimiento">✕</button></div></div>` }).join('')}</div>` }).join('')}</div>
      <p class="tiny dim" style="margin-top:12px">Arrastra una tarjeta a otra columna o cambia su estado. Nada de esto se envía a ningún servidor.</p>`
    bind()
  }
  function bind() {
    page.querySelectorAll('[data-o]').forEach(el => el.onclick = e => { e.preventDefault(); openPrograma(el.dataset.o) })
    page.querySelectorAll('[data-e]').forEach(el => el.onchange = () => S.set(el.dataset.e, { estado: el.value }))
    page.querySelectorAll('[data-pr]').forEach(el => el.onchange = () => S.set(el.dataset.pr, { proyecto: el.value }))
    page.querySelectorAll('[data-n]').forEach(el => el.onchange = () => S.set(el.dataset.n, { nota: el.value.slice(0, 2000) }))
    page.querySelectorAll('[data-del]').forEach(el => el.onclick = () => { S.remove(el.dataset.del); toast('Quitada del seguimiento') })
    page.querySelectorAll('.kcard').forEach(c => c.ondragstart = e => e.dataTransfer.setData('text/plain', c.dataset.id))
    page.querySelectorAll('.kcol').forEach(col => { col.ondragover = e => e.preventDefault(); col.ondrop = e => { e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); if (PROG.has(id)) S.set(id, { estado: col.dataset.col }) } })
    page.querySelector('#sexp').onclick = () => download('seguimiento-ayudas-cueva.json', S.exportJSON(), 'application/json')
    page.querySelector('#simp').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const n = S.importJSON(await f.text(), new Set(PROG.keys())); toast(`${n} seguimientos importados`) } catch (err) { toast('No se importó: ' + err.message) } e.target.value = '' }
  }
  const on = () => render(); window.addEventListener('cueva-seguimiento', on)
  render()
  return () => window.removeEventListener('cueva-seguimiento', on)
}
