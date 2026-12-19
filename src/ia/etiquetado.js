// Etiquetado débil y variantes de perfil (compartido por la compilación y el reentrenamiento en el navegador).
import { cribado } from './ranker.js'
export function weakGrade(profile, p) {
  if (cribado(profile, p).length) return 0
  const th = (profile.temas || []).filter(t => (p.temas || []).includes(t)).length
  const sh = (profile.sectores || []).some(s => (p.sectores || []).includes(s)), tr = (p.sectores || []).includes('transversal')
  if (th >= 2 && sh) return 3
  if (th >= 2 && tr) return 2
  if (th >= 1 && (sh || tr)) return 2
  if (th >= 1 || sh) return 1
  return 0
}
export function variants(projects) {
  const terr = ['Illes Balears', 'Comunitat Valenciana', 'País Vasco', 'Comunidad de Madrid', 'Andalucía', 'Galicia', 'Cantabria', 'Cataluña', 'Castilla y León', 'Aragón']
  const tipos = ['Pyme', 'Startup', 'Gran empresa']
  const out = []
  projects.forEach((p, i) => {
    out.push({ ...p, fam: i })
    out.push({ ...p, id: p.id + '~t', territorio: terr.filter(t => t !== p.territorio)[i % 9], fam: i })
    out.push({ ...p, id: p.id + '~b', tipo: tipos.filter(t => t !== p.tipo)[i % 2], consorcio: !p.consorcio, fam: i })
  })
  return out
}
// Grupos de entrenamiento: rasgos del motor + etiqueta (manual si existe y es compatible, si no débil)
export function buildGroups(motor, projects, overrides = {}) {
  return variants(projects).map(pr => {
    const rows = motor.featurize(pr), base = pr.id.split('~')[0]
    const m = [], y = rows.map(r => { const o = overrides[base]?.[r.p.id]; const w = weakGrade(pr, r.p); const man = o != null && (!pr.id.includes('~') || w > 0); m.push(man ? 1 : 0); return man ? o : w })
    return { id: pr.id, fam: pr.fam, ids: rows.map(r => r.p.id), X: rows.map(r => r.f), y, m }
  })
}
