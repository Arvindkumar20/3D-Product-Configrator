import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { ProductDef } from '../core/types'
import { useApp } from '../core/store'
import { paintAtlas } from './draw'

type Rig = { renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; controls: OrbitControls
  atlas: HTMLCanvasElement; tex: THREE.CanvasTexture; model?: THREE.Object3D; invalidate: () => void }
let rigRef: Rig | null = null
/** Used by the PDF generator. Renders synchronously so toDataURL is valid without preserveDrawingBuffer. */
export function capture3D(): string | null {
  if (!rigRef) return null
  rigRef.renderer.render(rigRef.scene, rigRef.camera); return rigRef.renderer.domElement.toDataURL('image/png')
}
const loader = new GLTFLoader()

export function Viewer3D({ product }: { product: ProductDef }) {
  const host = useRef<HTMLDivElement>(null)
  const rig = useRef<Rig | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const { config, tick } = useApp()

  useEffect(() => { // one-time scene setup
    const el = host.current!
    const renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true
    el.appendChild(renderer.domElement)
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#e9edf2')
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
    const sun = new THREE.DirectionalLight('#fff', 1.2); sun.position.set(5, 10, 6); sun.castShadow = true; scene.add(sun)
    const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.ShadowMaterial({ opacity: 0.25 }))
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground)
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200); camera.position.set(4, 3, 5)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true; controls.maxPolarAngle = Math.PI / 2.05; controls.minDistance = 2; controls.maxDistance = 15
    const atlas = document.createElement('canvas'); atlas.width = atlas.height = product.atlasSize
    const tex = new THREE.CanvasTexture(atlas); tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy()
    let raf = 0
    const draw = () => { raf = 0; if (controls.update()) invalidate(); renderer.render(scene, camera) }
    const invalidate = () => { if (!raf) raf = requestAnimationFrame(draw) }
    controls.addEventListener('change', invalidate)
    const resize = () => { const { clientWidth: w, clientHeight: h } = el; renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); invalidate() }
    const ro = new ResizeObserver(resize); ro.observe(el); resize()
    rig.current = rigRef = { renderer, scene, camera, controls, atlas, tex, invalidate }
    return () => { // dispose everything
      ro.disconnect(); cancelAnimationFrame(raf); controls.dispose(); tex.dispose(); pm.dispose()
      scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); [m.material].flat().forEach(x => x.dispose()) } })
      renderer.dispose(); renderer.domElement.remove(); rigRef = null
    }
  }, [product])

  useEffect(() => { // (re)load model when the model-driving option changes
    const r = rig.current!; const key = product.options.find(o => o.modelKey)!
    const url = key.values.find(v => v.id === config.options[key.id])!.model!
    let cancelled = false; setStatus('loading')
    loader.load(url, gltf => {
      if (cancelled) return
      if (r.model) { r.scene.remove(r.model) }
      const m = gltf.scene; const box = new THREE.Box3().setFromObject(m); const c = box.getCenter(new THREE.Vector3())
      m.position.set(-c.x, -box.min.y, -c.z); m.traverse(o => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = true })
      r.scene.add(m); r.model = m
      const size = box.getSize(new THREE.Vector3()).length()
      r.controls.target.set(0, size * 0.18, 0); r.camera.position.set(size * 0.9, size * 0.55, size * 1.1); r.controls.update()
      m.traverse(o => { const mesh = o as THREE.Mesh; if (!mesh.isMesh) return
        [mesh.material].flat().forEach((mat: any) => { if (mat.name === product.printable.material) { mat.map = r.tex; mat.color.set('#fff'); mat.needsUpdate = true } }) })
      setStatus('ready'); r.invalidate()
    }, undefined, err => { console.error(err); if (!cancelled) setStatus('error') })
    return () => { cancelled = true }
  }, [config.options[product.options.find(o => o.modelKey)!.id], product])

  useEffect(() => { // 2D -> 3D sync: repaint atlas, flag texture, redraw. Also tint tinted material.
    const r = rig.current!; const ctx = r.atlas.getContext('2d')!
    paintAtlas(ctx, product, config); r.tex.needsUpdate = true
    const t = product.tinted
    if (t && r.model) { const tint = product.options.find(o => o.id === t.option)!.values.find(v => v.id === config.options[t.option])?.tint
      r.model.traverse(o => { const mesh = o as THREE.Mesh; if (mesh.isMesh) [mesh.material].flat().forEach((mat: any) => { if (mat.name === t.material && tint) mat.color.set(tint) }) }) }
    r.invalidate()
  }, [config, tick, status, product])

  return <div className="viewer" ref={host}>
    {status === 'loading' && <div className="overlay">Loading 3D model…</div>}
    {status === 'error' && <div className="overlay err">Could not load the 3D model.</div>}
  </div>
}
