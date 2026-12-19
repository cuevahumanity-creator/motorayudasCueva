// Portada de acceso: constelación paramétrica animada y código de seis dígitos.
// El código se comprueba contra una huella SHA-256 con sal; el valor no figura en el código.
// Aviso: en una web estática esto es una barrera de acceso visual, no un control de seguridad:
// quien tenga los archivos puede leer los datos. Para confidencialidad real, repositorio privado.
import { cuevaMark } from './marca.js'

const SAL = 'cueva·motor-ayudas·v6|'
const HUELLA = '3bfed0fe7ec70f7e282afa7b117b2eb066216c55e92be74d989c93e482d0ca68'
const CLAVE_SESION = 'cueva-acceso-v6'

// SHA-256 (FIPS 180-4) en JavaScript puro: funciona igual en file:// y en https
export function sha256(msg) {
  const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]
  const bytes = new TextEncoder().encode(msg), l = bytes.length, n = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(n)
  m.set(bytes); m[l] = 0x80; const dv = new DataView(m.buffer); dv.setUint32(n - 4, l * 8); dv.setUint32(n - 8, Math.floor(l / 0x20000000))
  let H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]
  const r = (x, k) => (x >>> k) | (x << (32 - k)), W = new Uint32Array(64)
  for (let o = 0; o < n; o += 64) {
    for (let i = 0; i < 16; i++) W[i] = dv.getUint32(o + i * 4)
    for (let i = 16; i < 64; i++) { const s0 = r(W[i - 15], 7) ^ r(W[i - 15], 18) ^ (W[i - 15] >>> 3), s1 = r(W[i - 2], 17) ^ r(W[i - 2], 19) ^ (W[i - 2] >>> 10); W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0 }
    let [a, b, c, d, e, f, g, h] = H
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) >>> 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0
    }
    H = H.map((v, i) => (v + [a, b, c, d, e, f, g, h][i]) >>> 0)
  }
  return H.map(v => v.toString(16).padStart(8, '0')).join('')
}
export const accesoConcedido = () => { try { return sessionStorage.getItem(CLAVE_SESION) === HUELLA.slice(0, 16) } catch { return false } }
export const cerrarSesion = () => { try { sessionStorage.removeItem(CLAVE_SESION) } catch { } location.reload() }

export function mostrarPortada({ stats, onOk, onTheme }) {
  const g = document.createElement('div'); g.id = 'gate'
  g.innerHTML = `<canvas aria-hidden="true"></canvas>
  <button class="topbtn gtheme" type="button" aria-label="Cambiar tema" title="Cambiar tema claro / oscuro"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg></button>
  <div class="gbox"><div class="gmark">${cuevaMark({ size: 240, draw: true })}</div>
    <div class="gword">CUEVA</div><div class="gsub">Motor de ayudas · mercado · alianzas</div>
    <div class="gtitle">Inteligencia de financiación y socios para <span>CUEVA OS</span> y sus marcas</div>
    <form class="pin" autocomplete="off" aria-label="Código de acceso">${Array.from({ length: 6 }, (_, i) => `<input inputmode="numeric" pattern="[0-9]*" maxlength="1" aria-label="Dígito ${i + 1}" ${i === 0 ? 'autofocus' : ''}>`).join('')}</form>
    <div class="gmsg" role="status">Introduce el código de acceso de seis dígitos</div>
    <div class="gstats">${stats.map(([n, l]) => `<div><b>${n}</b>${l}</div>`).join('')}</div></div>
  <div class="gfoot">Acceso restringido · uso interno EDRO / CUEVA · revisión 19 dic 2026</div>`
  document.body.append(g)
  const ins = [...g.querySelectorAll('.pin input')], msg = g.querySelector('.gmsg'), pin = g.querySelector('.pin')
  g.querySelector('.gtheme').onclick = () => onTheme?.()
  let fallos = 0, bloqueo = 0
  const value = () => ins.map(i => i.value).join('')
  const check = () => {
    if (Date.now() < bloqueo) return
    const v = value(); if (v.length < 6) return
    if (sha256(SAL + v) === HUELLA) {
      pin.classList.add('ok'); msg.className = 'gmsg'; msg.textContent = 'Acceso concedido'
      try { sessionStorage.setItem(CLAVE_SESION, HUELLA.slice(0, 16)) } catch { }
      setTimeout(() => { onOk(); g.classList.add('out'); setTimeout(() => { stop(); g.remove() }, 750) }, 380)
    } else {
      fallos++; pin.classList.remove('err'); void pin.offsetWidth; pin.classList.add('err'); msg.className = 'gmsg bad'
      if (fallos >= 5) { bloqueo = Date.now() + 30000; fallos = 0; ins.forEach(i => i.disabled = true); const t = setInterval(() => { const s = Math.ceil((bloqueo - Date.now()) / 1000); if (s <= 0) { clearInterval(t); ins.forEach(i => i.disabled = false); msg.className = 'gmsg'; msg.textContent = 'Introduce el código de acceso de seis dígitos'; ins[0].focus() } else msg.textContent = `Demasiados intentos. Espera ${s} s.` }, 250) }
      else msg.textContent = 'Código incorrecto'
      setTimeout(() => { ins.forEach(i => i.value = ''); if (!ins[0].disabled) ins[0].focus() }, 420)
    }
  }
  ins.forEach((inp, i) => {
    inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, '').slice(-1); if (inp.value && i < 5) ins[i + 1].focus(); check() })
    inp.addEventListener('keydown', e => { if (e.key === 'Backspace' && !inp.value && i > 0) { ins[i - 1].focus(); ins[i - 1].value = '' } if (e.key === 'ArrowLeft' && i > 0) ins[i - 1].focus(); if (e.key === 'ArrowRight' && i < 5) ins[i + 1].focus() })
    inp.addEventListener('paste', e => { const t = (e.clipboardData?.getData('text') || '').replace(/\D/g, '').slice(0, 6); if (!t) return; e.preventDefault(); t.split('').forEach((c, k) => { if (ins[k]) ins[k].value = c }); ins[Math.min(5, t.length)].focus(); check() })
  })
  pin.addEventListener('submit', e => e.preventDefault())
  setTimeout(() => ins[0].focus(), 60)
  const stop = constelacion(g.querySelector('canvas'))
}

// Constelación: nodos sobre retícula hexagonal con deriva, enlaces por proximidad y pulsos de evento
function constelacion(cv) {
  const ctx = cv.getContext('2d'), cols = ['#00D4AA', '#0EA5E9', '#56DCE6', '#FF6B4A', '#F59E0B']
  let W = 0, H = 0, dpr = 1, nodes = [], pulses = [], raf, alive = true, mx = 0, my = 0
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const resize = () => {
    dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr
    const s = Math.max(64, Math.min(W, H) / 9); nodes = []
    for (let y = -s, r = 0; y < H + s; y += s * 0.866, r++) for (let x = -s + (r % 2) * s / 2; x < W + s; x += s) if (Math.random() < 0.62) nodes.push({ x0: x, y0: y, x, y, ph: Math.random() * 6.28, sp: 0.2 + Math.random() * 0.5, c: cols[Math.floor(Math.random() * cols.length)], r: 1 + Math.random() * 1.8, z: 0.4 + Math.random() * 0.6 })
  }
  const ro = new ResizeObserver(resize); ro.observe(cv); resize()
  const onMove = e => { mx = (e.clientX / W - 0.5); my = (e.clientY / H - 0.5) }
  addEventListener('pointermove', onMove)
  const light = () => document.documentElement.dataset.theme === 'light'
  const loop = t => {
    if (!alive) return; raf = requestAnimationFrame(loop)
    const s = t / 1000, L = light()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H)
    const g = ctx.createRadialGradient(W * 0.5, H * 0.45, 0, W * 0.5, H * 0.45, Math.max(W, H) * 0.7)
    g.addColorStop(0, L ? 'rgba(0,212,170,.10)' : 'rgba(0,212,170,.12)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H)
    for (const n of nodes) { const a = reduce ? 0 : s * n.sp + n.ph; n.x = n.x0 + Math.cos(a) * 9 * n.z - mx * 30 * n.z; n.y = n.y0 + Math.sin(a * 1.3) * 9 * n.z - my * 30 * n.z }
    ctx.lineWidth = 1
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d = dx * dx + dy * dy, lim = 140 * 140
      if (d < lim) { const al = (1 - d / lim) * 0.22 * a.z * b.z; ctx.strokeStyle = L ? `rgba(27,41,81,${al})` : `rgba(86,220,230,${al})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke()
        if (!reduce && Math.random() < 0.0006) pulses.push({ a, b, t: 0, c: a.c }) }
    }
    for (const n of nodes) { ctx.fillStyle = n.c; ctx.globalAlpha = 0.35 + 0.5 * n.z; ctx.beginPath(); ctx.arc(n.x, n.y, n.r * n.z + 0.4, 0, 7); ctx.fill() }
    ctx.globalAlpha = 1
    pulses = pulses.filter(p => (p.t += 0.012) < 1)
    for (const p of pulses) { const x = p.a.x + (p.b.x - p.a.x) * p.t, y = p.a.y + (p.b.y - p.a.y) * p.t; ctx.fillStyle = p.c; ctx.shadowColor = p.c; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill(); ctx.shadowBlur = 0 }
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.75)
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, L ? 'rgba(243,246,249,.9)' : 'rgba(5,7,10,.92)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H)
  }
  raf = requestAnimationFrame(loop)
  return () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('pointermove', onMove) }
}
