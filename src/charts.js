// Gráficos SVG propios, sin dependencias. Devuelven cadenas SVG escalables.
import { esc, num, num2, quantile } from './util.js'

const niceTicks = (lo, hi, n = 5) => {
  if (!isFinite(lo) || !isFinite(hi)) return [0]
  if (hi === lo) hi = lo + 1
  const raw = (hi - lo) / n, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(s => s * mag).find(s => s >= raw) || raw
  const t = []; for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) t.push(+v.toFixed(10)); return t
}
const fmtTick = v => Math.abs(v) >= 1e6 ? num2(v / 1e6, 1) + 'M' : Math.abs(v) >= 1e4 ? num(v / 1e3) + 'k' : num2(v, 2)

export function hbars(data, { w = 360, row = 22, max, fmt = v => num(v), labelW = 130 } = {}) {
  const m = max ?? Math.max(...data.map(d => d.value), 1e-9), H = data.length * row + 6
  return `<svg class="chart" viewBox="0 0 ${w} ${H}">${data.map((d, i) => {
    const y = i * row + 3, bw = Math.max(0, (w - labelW - 70) * d.value / m)
    return `<text x="0" y="${y + 14}">${esc(d.label)}</text><rect x="${labelW}" y="${y + 4}" width="${w - labelW - 70}" height="${row - 10}" rx="3" style="fill:var(--g04)"/><rect x="${labelW}" y="${y + 4}" width="${bw}" height="${row - 10}" rx="3" fill="${d.color || '#19d3b5'}"><title>${esc(d.label + ': ' + fmt(d.value) + (d.note ? ' · ' + d.note : ''))}</title></rect><text x="${w}" y="${y + 14}" text-anchor="end" style="fill:var(--txt);font-family:var(--mono)">${esc(fmt(d.value))}</text>`
  }).join('')}</svg>`
}

export function histogram(values, { w = 360, h = 150, bins = 24, color = '#19d3b5', fmt = v => num2(v, 1), unit = '', marks = [0.5, 0.9] } = {}) {
  if (!values.length) return ''
  const lo = Math.min(...values), hi = Math.max(...values), bw = (hi - lo) / bins || 1
  const c = new Array(bins).fill(0); for (const v of values) c[Math.min(bins - 1, Math.floor((v - lo) / bw))]++
  const mx = Math.max(...c), pl = 6, pb = 22, iw = w - pl * 2, ih = h - pb - 8
  const X = v => pl + (v - lo) / (hi - lo || 1) * iw
  let s = `<svg class="chart" viewBox="0 0 ${w} ${h}">`
  c.forEach((n, i) => { const bh = n / mx * ih; s += `<rect x="${pl + i * iw / bins + 1}" y="${8 + ih - bh}" width="${iw / bins - 2}" height="${bh}" rx="2" fill="${color}" opacity=".8"/>` })
  marks.forEach((q, qi) => { const v = quantile(values, q), x = X(v); s += `<line x1="${x}" x2="${x}" y1="4" y2="${8 + ih}" stroke="#ff8a3d" stroke-dasharray="3 3"/><text x="${x + 3}" y="${14 + qi * 13}" style="fill:#ff8a3d">P${q * 100} ${esc(fmt(v))}${unit}</text>` })
  s += `<line class="ax" x1="${pl}" x2="${w - pl}" y1="${8 + ih}" y2="${8 + ih}"/><text x="${pl}" y="${h - 5}">${esc(fmt(lo))}${unit}</text><text x="${w - pl}" y="${h - 5}" text-anchor="end">${esc(fmt(hi))}${unit}</text></svg>`
  return s
}

export function lines(series, { w = 420, h = 180, xLabel = '', yLabel = '', yMin, yMax, fmtX = v => num2(v, 1), fmtY = fmtTick, band } = {}) {
  const pts = series.flatMap(s => s.pts)
  if (!pts.length) return ''
  const x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0]))
  const y0 = yMin ?? Math.min(0, ...pts.map(p => p[1])), y1 = yMax ?? Math.max(...pts.map(p => p[1])) * 1.08
  const pl = 44, pr = 10, pt = 10, pb = 28, iw = w - pl - pr, ih = h - pt - pb
  const X = v => pl + (v - x0) / (x1 - x0 || 1) * iw, Y = v => pt + ih - (v - y0) / (y1 - y0 || 1) * ih
  let s = `<svg class="chart" viewBox="0 0 ${w} ${h}">`
  for (const t of niceTicks(y0, y1, 4)) s += `<line class="grid" x1="${pl}" x2="${w - pr}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${pl - 6}" y="${Y(t) + 3}" text-anchor="end">${esc(fmtY(t))}</text>`
  for (const t of niceTicks(x0, x1, 6)) s += `<text x="${X(t)}" y="${h - 12}" text-anchor="middle">${esc(fmtX(t))}</text>`
  if (band) s += `<rect x="${pl}" y="${Y(band[1])}" width="${iw}" height="${Math.max(0, Y(band[0]) - Y(band[1]))}" fill="rgba(25,211,181,.07)"/>`
  for (const se of series) {
    if (se.area) s += `<path d="M${X(se.pts[0][0])},${Y(y0)} ${se.pts.map(p => `L${X(p[0])},${Y(p[1])}`).join(' ')} L${X(se.pts.at(-1)[0])},${Y(y0)}Z" fill="${se.color}" opacity=".12"/>`
    s += `<path d="${se.pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]) + ',' + Y(p[1])).join(' ')}" fill="none" stroke="${se.color}" stroke-width="${se.width || 2}" ${se.dash ? `stroke-dasharray="${se.dash}"` : ''}/>`
    if (se.dots) for (const p of se.pts) s += `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="3" fill="${se.color}"><title>${esc(fmtX(p[0]) + ' → ' + fmtY(p[1]))}</title></circle>`
    if (se.err) for (const [x, lo, hi] of se.err) s += `<line x1="${X(x)}" x2="${X(x)}" y1="${Y(lo)}" y2="${Y(hi)}" stroke="${se.color}" opacity=".6"/>`
  }
  s += `<text x="${pl}" y="${h - 1}" style="fill:var(--dim)">${esc(xLabel)}</text><text x="${w - pr}" y="${pt - 1}" text-anchor="end" style="fill:var(--dim)">${esc(yLabel)}</text></svg>`
  return s
}

export function scatter(points, { w = 420, h = 260, xLabel = '', yLabel = '', fmtX = fmtTick, fmtY = fmtTick, frontier } = {}) {
  if (!points.length) return ''
  const xs = points.map(p => p.x), ys = points.map(p => p.y)
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys)
  const pl = 46, pr = 14, pt = 14, pb = 30, iw = w - pl - pr, ih = h - pt - pb
  const padx = (x1 - x0) * .06 || 1, pady = (y1 - y0) * .08 || 1
  const X = v => pl + (v - x0 + padx) / (x1 - x0 + 2 * padx) * iw, Y = v => pt + ih - (v - y0 + pady) / (y1 - y0 + 2 * pady) * ih
  let s = `<svg class="chart" viewBox="0 0 ${w} ${h}">`
  for (const t of niceTicks(y0 - pady, y1 + pady, 4)) s += `<line class="grid" x1="${pl}" x2="${w - pr}" y1="${Y(t)}" y2="${Y(t)}"/><text x="${pl - 6}" y="${Y(t) + 3}" text-anchor="end">${esc(fmtY(t))}</text>`
  for (const t of niceTicks(x0 - padx, x1 + padx, 5)) s += `<text x="${X(t)}" y="${h - 14}" text-anchor="middle">${esc(fmtX(t))}</text>`
  if (frontier?.length > 1) s += `<path d="${frontier.map((p, i) => (i ? 'L' : 'M') + X(p.x) + ',' + Y(p.y)).join(' ')}" fill="none" stroke="#ff8a3d" stroke-width="1.5" stroke-dasharray="5 4"/>`
  for (const p of points) s += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="${p.r || 4}" fill="${p.color || '#19d3b5'}" fill-opacity="${p.hi ? 1 : .55}" stroke="${p.hi ? '#fff' : 'none'}" stroke-width="1.5" ${p.id ? `data-id="${esc(p.id)}" style="cursor:pointer"` : ''}><title>${esc(p.label || '')}</title></circle>`
  s += `<text x="${pl}" y="${h - 1}" style="fill:var(--dim)">${esc(xLabel)}</text><text x="${pl}" y="${pt - 3}" style="fill:var(--dim)">${esc(yLabel)}</text></svg>`
  return s
}

export function radar(series, axes, maxes, { size = 260 } = {}) {
  const c = size / 2, R = c - 46, n = axes.length
  const pt = (i, f) => [c + R * f * Math.sin(2 * Math.PI * i / n), c - R * f * Math.cos(2 * Math.PI * i / n)]
  let s = `<svg class="chart" viewBox="0 0 ${size} ${size}">`
  for (const f of [.25, .5, .75, 1]) s += `<polygon points="${axes.map((_, i) => pt(i, f).join(',')).join(' ')}" fill="none" class="grid" style="stroke:var(--g08)"/>`
  axes.forEach((a, i) => { const [x, y] = pt(i, 1), [lx, ly] = pt(i, 1.2); s += `<line x1="${c}" y1="${c}" x2="${x}" y2="${y}" style="stroke:var(--g08)"/><text x="${lx}" y="${ly + 3}" text-anchor="middle">${esc(a)}</text>` })
  for (const se of series) s += `<polygon points="${se.vals.map((v, i) => pt(i, Math.max(0, v) / maxes[i]).join(',')).join(' ')}" fill="${se.color}" fill-opacity=".16" stroke="${se.color}" stroke-width="2"><title>${esc(se.name)}</title></polygon>`
  return s + '</svg>'
}

// Cascada: pasos {label, value, kind: 'total'|'delta'}
export function waterfall(steps, { w = 640, h = 230, fmt = v => num(v) + ' €' } = {}) {
  const pl = 8, pr = 8, pt = 22, pb = 46, iw = w - pl - pr, ih = h - pt - pb
  let run = 0; const bars = steps.map(s => { if (s.kind === 'total') { run = s.value; return { ...s, a: 0, b: s.value } } const a = run; run += s.value; return { ...s, a, b: run } })
  const mx = Math.max(...bars.map(b => Math.max(b.a, b.b)), 1)
  const bw = iw / bars.length, Y = v => pt + ih - v / mx * ih
  let s = `<svg class="chart" viewBox="0 0 ${w} ${h}"><line class="ax" x1="${pl}" x2="${w - pr}" y1="${Y(0)}" y2="${Y(0)}"/>`
  bars.forEach((b, i) => {
    const x = pl + i * bw + 6, top = Y(Math.max(b.a, b.b)), hh = Math.max(1.5, Math.abs(Y(b.a) - Y(b.b)))
    const col = b.color || (b.kind === 'total' ? '#4aa8ff' : b.value < 0 ? '#ff5d5d' : '#19d3b5')
    s += `<rect x="${x}" y="${top}" width="${bw - 12}" height="${hh}" rx="3" fill="${col}" opacity=".9"><title>${esc(b.label + ': ' + fmt(b.value))}</title></rect>`
    if (i < bars.length - 1) s += `<line x1="${x + bw - 12}" x2="${x + bw + 6}" y1="${Y(b.b)}" y2="${Y(b.b)}" style="stroke:var(--g25)" stroke-dasharray="2 2"/>`
    s += `<text x="${x + (bw - 12) / 2}" y="${top - 6}" text-anchor="middle" style="fill:var(--txt);font-family:var(--mono);font-size:10px">${esc((b.kind !== 'total' && b.value > 0 ? '+' : '') + fmt(b.value))}</text>`
    const words = String(b.label).split(' '), l1 = [], l2 = []; for (const wd of words) ((l1.join(' ') + ' ' + wd).length < 15 && !l2.length ? l1 : l2).push(wd)
    s += `<text x="${x + (bw - 12) / 2}" y="${h - pb + 16}" text-anchor="middle">${esc(l1.join(' '))}</text><text x="${x + (bw - 12) / 2}" y="${h - pb + 29}" text-anchor="middle">${esc(l2.join(' '))}</text>`
  })
  return s + '</svg>'
}

export function gantt(rows, { w = 900, from, to, today, row = 26 } = {}) {
  const pl = 230, pr = 16, pt = 28, H = pt + rows.length * row + 8, iw = w - pl - pr
  const X = d => pl + (d - from) / (to - from) * iw
  let s = `<svg class="chart" viewBox="0 0 ${w} ${H}">`
  for (let d = new Date(from.getFullYear(), from.getMonth(), 1); d <= to; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    if (d < from) continue
    s += `<line class="grid" x1="${X(d)}" x2="${X(d)}" y1="${pt - 6}" y2="${H}"/><text x="${X(d) + 3}" y="${pt - 10}">${d.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' })}</text>`
  }
  rows.forEach((r, i) => {
    const y = pt + i * row, x0 = X(Math.max(r.start, from)), x1 = X(Math.min(r.end, to))
    s += `<text x="0" y="${y + 16}" style="fill:${r.group ? '#19d3b5' : 'var(--txt)'};font-weight:${r.group ? 600 : 400}">${esc(r.label)}</text>`
    if (!r.group) s += `<rect x="${x0}" y="${y + 5}" width="${Math.max(3, x1 - x0)}" height="${row - 10}" rx="4" fill="${r.color || '#19d3b5'}" opacity="${r.dash ? .35 : .85}" ${r.dash ? 'stroke="' + r.color + '" stroke-dasharray="4 3"' : ''}><title>${esc(r.label + ' · ' + r.start.toLocaleDateString('es-ES') + ' → ' + r.end.toLocaleDateString('es-ES') + (r.note ? ' · ' + r.note : ''))}</title></rect>`
    if (r.milestone) s += `<path d="M${X(r.end)},${y + 4} l6,8 -6,8 -6,-8z" fill="#ff8a3d"/>`
  })
  if (today) s += `<line x1="${X(today)}" x2="${X(today)}" y1="${pt - 18}" y2="${H}" stroke="#ff8a3d" stroke-width="1.5"/><text x="${X(today) + 4}" y="${pt - 18}" style="fill:#ff8a3d">${today.toLocaleDateString('es-ES')}</text>`
  return s + '</svg>'
}

export function tornado(rows, { w = 520, row = 24, fmt = v => num(v) + ' €', base = 0 } = {}) {
  const pl = 190, pr = 70, iw = w - pl - pr, H = rows.length * row + 24
  const ext = Math.max(1, ...rows.flatMap(r => [Math.abs(r.lo - base), Math.abs(r.hi - base)]))
  const X = v => pl + iw / 2 + (v - base) / ext * iw / 2
  let s = `<svg class="chart" viewBox="0 0 ${w} ${H}"><line x1="${X(base)}" x2="${X(base)}" y1="0" y2="${H - 16}" style="stroke:var(--g30)"/>`
  rows.forEach((r, i) => {
    const y = i * row + 2
    s += `<text x="0" y="${y + 15}">${esc(r.label)}</text>`
    const a = Math.min(r.lo, r.hi), b = Math.max(r.lo, r.hi)
    s += `<rect x="${X(Math.min(a, base))}" y="${y + 4}" width="${Math.max(0, X(base) - X(Math.min(a, base)))}" height="${row - 9}" fill="#ff5d5d" opacity=".75"/><rect x="${X(base)}" y="${y + 4}" width="${Math.max(0, X(Math.max(b, base)) - X(base))}" height="${row - 9}" fill="#19d3b5" opacity=".8"/>`
    s += `<text x="${w}" y="${y + 15}" text-anchor="end" style="font-family:var(--mono)">${esc(fmt(b - a))}</text>`
  })
  s += `<text x="${X(base)}" y="${H - 3}" text-anchor="middle">${esc('base ' + fmt(base))}</text>`
  return s + '</svg>'
}

export function stacked(rows, keys, colors, { w = 420, row = 22, labelW = 140 } = {}) {
  const H = rows.length * row + 4
  let s = `<svg class="chart" viewBox="0 0 ${w} ${H}">`
  rows.forEach((r, i) => {
    const y = i * row + 2; let x = labelW
    s += `<text x="0" y="${y + 14}">${esc(r.label)}</text>`
    keys.forEach((k, j) => { const ww = (w - labelW) * (r[k] || 0); s += `<rect x="${x}" y="${y + 3}" width="${Math.max(0, ww)}" height="${row - 8}" fill="${colors[j]}"><title>${esc(r.label + ' · ' + k + ' ' + num2((r[k] || 0) * 100, 1) + ' %')}</title></rect>`; x += ww })
  })
  return s + '</svg>'
}
