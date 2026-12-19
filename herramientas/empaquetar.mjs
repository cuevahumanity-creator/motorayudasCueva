// Empaquetado rápido (sin reentrenar): src/ → app/plataforma.js y huellas de recursos en index.html
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), sha = b => crypto.createHash('sha256').update(b).digest('hex')
await build({ entryPoints: [path.join(ROOT, 'src', 'main.js')], bundle: true, format: 'iife', target: 'es2020', outfile: path.join(ROOT, 'app', 'plataforma.js'), minify: true, legalComments: 'eof', logLevel: 'warning' })
const idx = path.join(ROOT, 'index.html')
let html = fs.readFileSync(idx, 'utf8')
html = html.replace(/app\/(plataforma\.js|plataforma\.css|datos\.js|modelo\.js|perte\.js)(\?h=[0-9a-f]+)?/g, (m, f) => 'app/' + f + '?h=' + sha(fs.readFileSync(path.join(ROOT, 'app', f))).slice(0, 10))
fs.writeFileSync(idx, html)
console.log('Paquete', (fs.statSync(path.join(ROOT, 'app', 'plataforma.js')).size / 1024).toFixed(0), 'KB')
