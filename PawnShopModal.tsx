import React, { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { pawnItems, formatPrice } from './pawnCatalog'
import { buildNormalizedModel } from './pawnModels'
import './pawnShop.css'

function AntiqueViewport({ item, autoSpin, resetTick }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const spinRef = useRef(autoSpin)
  spinRef.current = autoSpin
  const apiRef = useRef<{ zoom: (d: number) => void; reset: () => void } | null>(null)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const host = hostRef.current
    if (!canvas || !host) return

    let renderer: T.WebGLRenderer | null = null
    try {
      const ctx = canvas.getContext('webgl2', { antialias: true, alpha: true })
        || canvas.getContext('webgl', { antialias: true, alpha: true })
      if (!ctx) throw new Error('No WebGL')
      renderer = new T.WebGLRenderer({ canvas, context: ctx, antialias: true, alpha: true })
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
      renderer.toneMapping = T.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.18
    } catch {
      setFallback(true)
      return
    }
    setFallback(false)

    const scene = new T.Scene()
    const camera = new T.PerspectiveCamera(38, 1, 0.05, 30)

    // Warm antique studio lighting rig
    scene.add(new T.HemisphereLight(0xfff4da, 0x4b352c, 1.9))
    const key = new T.DirectionalLight(0xffe5ae, 2.7)
    key.position.set(2.8, 3.8, 3.2)
    scene.add(key)
    const rim = new T.DirectionalLight(0x9be9db, 1.75)
    rim.position.set(-2.6, 2.2, -2.5)
    scene.add(rim)
    const fill = new T.PointLight(0xffc070, 7.0, 10, 1.4)
    fill.position.set(-1.6, 1.3, 2.4)
    scene.add(fill)

    const turntable = new T.Group()
    scene.add(turntable)

    const { group: model, size, radius } = buildNormalizedModel(item.id)
    turntable.add(model)

    // Velvet-and-brass inspection plinth underneath the antique
    const plinth = new T.Group()
    const plinthY = -size.y / 2 - 0.045
    const rimMesh = new T.Mesh(
      new T.CylinderGeometry(radius * 0.92, radius * 0.98, 0.055, 36),
      new T.MeshStandardMaterial({ color: 0xb98b34, roughness: 0.34, metalness: 0.78 })
    )
    const topMesh = new T.Mesh(
      new T.CylinderGeometry(radius * 0.86, radius * 0.86, 0.018, 36),
      new T.MeshStandardMaterial({ color: 0x5c1a22, roughness: 0.92, metalness: 0.0 })
    )
    topMesh.position.y = 0.032
    plinth.add(rimMesh, topMesh)
    plinth.position.y = plinthY
    turntable.add(plinth)

    const defaultDist = Math.max(1.15, radius * 3.1)
    const minDist = Math.max(0.65, radius * 1.55)
    const maxDist = Math.max(2.6, radius * 5.2)

    let yaw = 0.55
    let pitch = 0.28
    let dist = defaultDist
    let dragging = false
    let lastX = 0
    let lastY = 0
    let lastPinch: number | null = null
    const pointers = new Map<number, { x: number; y: number }>()

    const applyCamera = () => {
      const clampedPitch = T.MathUtils.clamp(pitch, -0.45, 1.15)
      pitch = clampedPitch
      dist = T.MathUtils.clamp(dist, minDist, maxDist)
      camera.position.set(
        Math.sin(yaw) * Math.cos(pitch) * dist,
        Math.sin(pitch) * dist + 0.02,
        Math.cos(yaw) * Math.cos(pitch) * dist
      )
      camera.lookAt(0, 0, 0)
    }

    let rotated = false
    const resize = () => {
      rotated = getComputedStyle(host).getPropertyValue('--rotated').trim() === '1'
      const w = host.clientWidth || 320
      const h = host.clientHeight || 260
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer!.setSize(w, h, false)
    }
    resize()
    applyCamera()

    const onDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pointers.size === 1) {
        dragging = true
        lastX = e.clientX
        lastY = e.clientY
      } else if (pointers.size === 2) {
        const [a, b] = Array.from(pointers.values())
        lastPinch = Math.hypot(a.x - b.x, a.y - b.y)
      }
    }
    const onMove = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (pointers.size === 2) {
        const [a, b] = Array.from(pointers.values())
        const span = Math.hypot(a.x - b.x, a.y - b.y)
        if (lastPinch !== null && span > 0) dist *= lastPinch / span
        lastPinch = span
        applyCamera()
        return
      }
      if (!dragging) return
      const dx = e.clientX - lastX
      const dy = e.clientY - lastY
      lastX = e.clientX
      lastY = e.clientY
      yaw -= (rotated ? dy : dx) * 0.011
      pitch += (rotated ? -dx : dy) * 0.008
      applyCamera()
    }
    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId)
      if (pointers.size < 2) lastPinch = null
      if (pointers.size === 0) dragging = false
      if (pointers.size === 1) {
        const [remaining] = pointers.values()
        lastX = remaining.x
        lastY = remaining.y
      }
    }
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      dist *= 1 + Math.sign(e.deltaY) * 0.1
      applyCamera()
    }

    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointercancel', onUp)
    canvas.addEventListener('lostpointercapture', onUp)
    canvas.addEventListener('wheel', onWheel, { passive: false })

    const observer = new ResizeObserver(resize)
    observer.observe(host)

    apiRef.current = {
      zoom(delta) {
        dist *= delta
        applyCamera()
      },
      reset() {
        yaw = 0.55
        pitch = 0.28
        dist = defaultDist
        applyCamera()
      }
    }

    let raf = 0
    let prev = performance.now()
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000)
      prev = now
      if (!dragging && spinRef.current) {
        yaw += dt * 0.55
        applyCamera()
      }
      renderer!.render(scene, camera)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      apiRef.current = null
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('lostpointercapture', onUp)
      canvas.removeEventListener('wheel', onWheel)
      scene.traverse((obj: any) => {
        obj.geometry?.dispose()
        if (Array.isArray(obj.material)) obj.material.forEach((m: any) => m.dispose())
        else { obj.material?.map?.dispose(); obj.material?.dispose() }
      })
      renderer?.dispose()
    }
  }, [item.id])

  useEffect(() => {
    if (resetTick > 0) apiRef.current?.reset()
  }, [resetTick])

  if (fallback) {
    return (
      <div className="pawnStage pawnFallback" ref={hostRef}>
        <div>
          <strong>{item.name}</strong>
          <span>3D preview requires WebGL</span>
        </div>
      </div>
    )
  }

  return (
    <div className="pawnStage" ref={hostRef}>
      <canvas ref={canvasRef} aria-label={`${item.name} 3D model`} />
      <div className="pawnZoom">
        <button type="button" aria-label="Zoom out" onClick={() => apiRef.current?.zoom(1.18)}>−</button>
        <button type="button" aria-label="Zoom in" onClick={() => apiRef.current?.zoom(0.84)}>+</button>
      </div>
      <span className="pawnHint">Drag to rotate · Scroll or pinch to zoom</span>
    </div>
  )
}

export default function PawnShopModal({
  item,
  onSelect,
  onCatalog,
  onClose
}: {
  item: (typeof pawnItems)[number] | null
  onSelect: (next: (typeof pawnItems)[number]) => void
  onCatalog: () => void
  onClose: () => void
}) {
  const [autoSpin, setAutoSpin] = useState(true)
  const [resetTick, setResetTick] = useState(0)

  const index = item ? pawnItems.findIndex(entry => entry.id === item.id) : -1
  const step = (delta: number) => {
    if (index < 0) return
    const next = pawnItems[(index + delta + pawnItems.length) % pawnItems.length]
    onSelect(next)
    setResetTick(t => t + 1)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
      } else if (item && e.key === 'ArrowLeft') step(-1)
      else if (item && e.key === 'ArrowRight') step(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="pawnVeil" role="dialog" aria-modal="true" aria-label={item ? `${item.name} 3D inspection` : 'Pawn Shop catalog'} onClick={onClose}>
      <div className={`pawnCard ${item ? 'pawnInspect' : 'pawnCatalog'}`} onClick={e => e.stopPropagation()}>
        <header className="pawnHeader">
          <div>
            <small>PURANI GALI · DISPLAY ONLY</small>
            <h2>{item ? item.name : 'Pawn Shop Antiques'}</h2>
          </div>
          <div className="pawnHeaderActions">
            {item && (
              <button type="button" className="pawnGhost" onClick={onCatalog}>
                All ({pawnItems.length})
              </button>
            )}
            <button type="button" className="pawnClose" aria-label="Close Pawn Shop" onClick={onClose}>
              Close
            </button>
          </div>
        </header>

        {!item ? (
          <>
            <div className="pawnGrid">
              {pawnItems.map(entry => (
                <button
                  key={entry.id}
                  type="button"
                  className="pawnTile"
                  onClick={() => onSelect(entry)}
                >
                  <span className="pawnTag">{entry.category} · {entry.era}</span>
                  <strong>{entry.name}</strong>
                  <span className="pawnMeta">{entry.condition}</span>
                  <b className="pawnPrice">{formatPrice(entry.price)}</b>
                  <em>View in 3D →</em>
                </button>
              ))}
            </div>
            <p className="pawnNote">Tap any antique to rotate &amp; inspect it in 3D. Prices are listed for viewing only.</p>
          </>
        ) : (
          <div className="pawnBody">
            <AntiqueViewport item={item} autoSpin={autoSpin} resetTick={resetTick} />
            <div className="pawnDetails">
              <div className="pawnPriceRow">
                <b className="pawnPriceBig">{formatPrice(item.price)}</b>
                <span className="pawnBadge">Display only</span>
              </div>
              <dl className="pawnSpecs">
                <div><dt>Era</dt><dd>{item.era}</dd></div>
                <div><dt>Category</dt><dd>{item.category}</dd></div>
                <div><dt>Condition</dt><dd>{item.condition}</dd></div>
              </dl>
              <p className="pawnDesc">{item.description}</p>
              <div className="pawnTools">
                <button
                  type="button"
                  aria-pressed={autoSpin}
                  onClick={() => setAutoSpin(v => !v)}
                >
                  {autoSpin ? 'Pause spin' : 'Auto spin'}
                </button>
                <button type="button" onClick={() => setResetTick(t => t + 1)}>
                  Reset view
                </button>
              </div>
              <div className="pawnPager">
                <button type="button" onClick={() => step(-1)}>← Prev</button>
                <span>{index + 1} / {pawnItems.length}</span>
                <button type="button" onClick={() => step(1)}>Next →</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
