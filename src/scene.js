// Núcleo 3D compartido: renderizador, cámara, controles orbitales, bloom, entorno PBR,
// etiquetas CSS2D, selección por rayos y transiciones de cámara.
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { smooth5 } from './util.js'
export { THREE, CSS2DObject }

export function createViewer(host, { bloom = 0.55, bloomRadius = 0.5, bloomThreshold = 0.82, bg = 0x060a0f, fog = null, fov = 42, near = 0.5, far = 6000, env = true, shadows = false, exposure = 1.0 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true })
  let pr = Math.min(devicePixelRatio, 1.5)
  renderer.setPixelRatio(pr)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = exposure
  renderer.shadowMap.enabled = shadows
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  host.append(renderer.domElement)
  const css = new CSS2DRenderer(); css.domElement.style.cssText = 'position:absolute;inset:0;pointer-events:none'
  host.append(css.domElement)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(bg)
  if (fog) scene.fog = new THREE.FogExp2(bg, fog)
  const camera = new THREE.PerspectiveCamera(fov, 1, near, far)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true; controls.dampingFactor = 0.08
  let pmrem
  if (env) { pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture }

  const composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  const bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), bloom, bloomRadius, bloomThreshold)
  if (bloom > 0) composer.addPass(bloomPass)
  composer.addPass(new OutputPass())

  const frames = new Set(); let raf = 0, alive = true, last = performance.now()
  const resize = () => {
    const w = host.clientWidth || 1, h = host.clientHeight || 1
    renderer.setSize(w, h); composer.setSize(w, h); css.setSize(w, h)
    camera.aspect = w / h; camera.updateProjectionMatrix()
  }
  const ro = new ResizeObserver(resize); ro.observe(host); resize()

  let tween = null
  function flyTo(pos, target, ms = 1400) {
    tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...pos), t1: new THREE.Vector3(...target), start: performance.now(), ms }
  }
  // Resolución dinámica: ajusta la densidad de píxeles para sostener ~40 fps en equipos modestos
  let fpsAcc = 0, fpsN = 0, fpsT = 0
  const adapt = (dt) => {
    fpsAcc += dt; fpsN++; fpsT += dt
    if (fpsT < 1.5) return
    const fps = fpsN / fpsAcc; fpsAcc = fpsN = fpsT = 0
    const next = fps < 34 ? Math.max(0.6, pr * 0.82) : fps > 55 ? Math.min(Math.min(devicePixelRatio, 1.5), pr * 1.1) : pr
    if (Math.abs(next - pr) > 0.02) { pr = next; renderer.setPixelRatio(pr); composer.setPixelRatio?.(pr); resize() }
  }
  const loop = now => {
    if (!alive) return
    raf = requestAnimationFrame(loop)
    const rawDt = (now - last) / 1000, dt = Math.min(0.1, rawDt); last = now
    if (document.hidden) return
    adapt(Math.min(0.5, rawDt))
    if (tween) {
      const k = Math.min(1, (now - tween.start) / tween.ms), s = smooth5(k)
      camera.position.lerpVectors(tween.p0, tween.p1, s); controls.target.lerpVectors(tween.t0, tween.t1, s)
      if (k >= 1) tween = null
    }
    controls.update()
    for (const f of frames) f(dt, now / 1000)
    composer.render(); css.render(scene, camera)
  }
  raf = requestAnimationFrame(loop)

  // Selección por rayos
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2()
  function pick(ev, objects, recursive = false) {
    const r = renderer.domElement.getBoundingClientRect()
    mouse.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1)
    ray.setFromCamera(mouse, camera)
    return ray.intersectObjects(objects, recursive)[0] || null
  }
  // distinguir clic de arrastre
  let down = null
  renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY] })
  const isClick = e => down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5

  function dispose() {
    alive = false; cancelAnimationFrame(raf); ro.disconnect()
    scene.traverse(o => { o.geometry?.dispose?.(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { x.map?.dispose?.(); x.dispose?.() }) })
    pmrem?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.()
    renderer.domElement.remove(); css.domElement.remove()
  }
  return { THREE, renderer, scene, camera, controls, composer, bloomPass, css, onFrame: f => (frames.add(f), () => frames.delete(f)), flyTo, pick, isClick, dispose, dom: renderer.domElement }
}

export function label(text, cls = 'lbl3d') {
  const el = document.createElement('div'); el.className = cls; el.textContent = text
  return new CSS2DObject(el)
}

// Rejilla técnica de suelo con líneas que se desvanecen
export function techGrid(size = 2000, div = 80, color = 0x19d3b5, opacity = 0.08) {
  const g = new THREE.GridHelper(size, div, color, color)
  g.material.transparent = true; g.material.opacity = opacity; g.material.depthWrite = false
  return g
}

// Material emisivo para líneas y elementos luminosos
export const glow = (color, intensity = 1.6) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), toneMapped: false })

// Retira un objeto de la escena liberando geometrías y los nodos DOM de sus etiquetas CSS2D
export function disposeTree(obj) {
  if (!obj) return
  obj.parent?.remove(obj)
  obj.traverse(o => { if (o.isCSS2DObject) o.element.remove(); o.geometry?.dispose?.() })
}
