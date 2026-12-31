import * as T from 'three'
import { pawnCenter, pawnItems, formatPrice } from './pawnCatalog.js'
import { pawnZone } from './pawnHouse.js'
import { buildAntiqueModel } from './pawnModels.js'

function createPriceTag(item) {
  if (!globalThis.document?.createElement) return null
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 96
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.fillStyle = '#1b110d'
  ctx.beginPath()
  ctx.roundRect(6, 6, 244, 84, 18)
  ctx.fill()
  ctx.strokeStyle = '#e2b254'
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.fillStyle = '#fff0cb'
  ctx.font = 'bold 26px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.fillText(item.name, 128, 39, 224)
  ctx.fillStyle = '#ffcb62'
  ctx.font = 'bold 30px system-ui, sans-serif'
  ctx.fillText(formatPrice(item.price), 128, 74, 224)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const sprite = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false }))
  sprite.scale.set(0.86, 0.32, 1)
  return sprite
}

export function pawnShop(scene) {
  const root = new T.Group()
  root.name = 'Pawn Shop Antiques'
  scene.add(root)

  const hits = []
  const tags = []
  const records = []
  const hitMat = new T.MeshBasicMaterial({ transparent: true, opacity: 0, colorWrite: false, depthWrite: false })

  for (const item of pawnItems) {
    const { x, y, z, rotY, scale, hitRadius, hitHeight } = item.slot
    const model = buildAntiqueModel(item.id)
    model.position.set(x, y, z)
    model.rotation.y = rotY
    model.scale.setScalar(scale)
    model.userData.pawnItemId = item.id
    root.add(model)

    // Generous invisible cylinder collider makes mobile & desktop tapping reliable.
    const hitMesh = new T.Mesh(new T.CylinderGeometry(hitRadius, hitRadius, hitHeight, 10), hitMat)
    hitMesh.position.set(x, y + hitHeight / 2, z)
    hitMesh.userData.pawnItemId = item.id
    hitMesh.visible = false // raycast directly without drawing transparent geometry
    root.add(hitMesh)
    hits.push(hitMesh)

    const tag = createPriceTag(item)
    if (tag) {
      tag.position.set(x, y + hitHeight + 0.16, z)
      tag.visible = false
      root.add(tag)
      tags.push({ tag, item })
    }
    records.push({ item, model, hitMesh })
  }

  // Warm interior lighting so antique brass, bakelite, and wood pop against the darker shop.
  const lamp = new T.PointLight(0xffbd6b, 18, 12, 1.5)
  lamp.position.set(25.0, 2.75, -8)
  const counterLamp = new T.PointLight(0xffcf82, 14, 9, 1.5)
  counterLamp.position.set(23.15, 2.45, -8)
  const lanternGlow = new T.PointLight(0xff922e, 5.5, 4.5, 1.8)
  lanternGlow.position.set(26.4, 1.25, -10.95)
  root.add(lamp, counterLamp, lanternGlow)

  const ray = new T.Raycaster()
  const ndc = new T.Vector2()

  function nearestItem(pos, maxDist = 2.6) {
    let best = null
    let bestDist = maxDist
    for (const item of pawnItems) {
      const d = Math.hypot(pos.x - item.slot.x, pos.z - item.slot.z)
      if (d < bestDist) {
        bestDist = d
        best = item
      }
    }
    return best
  }

  return {
    items: pawnItems,
    status(pos) {
      const zone = pawnZone(pos.x, pos.z)
      if (!zone) return null
      return {
        zone,
        count: pawnItems.length,
        nearby: nearestItem(pos)
      }
    },
    pick(camera, dx, dy, width, height) {
      if (!width || !height) return null
      camera.updateMatrixWorld()
      root.updateMatrixWorld(true)
      ndc.set((dx * 2) / width, (-dy * 2) / height)
      ray.setFromCamera(ndc, camera)
      const found = ray.intersectObjects(hits, false)
      if (!found.length) return null
      const id = found[0].object.userData.pawnItemId
      return pawnItems.find(item => item.id === id) || null
    },
    animate(now, pos) {
      const d = Math.hypot(pos.x - pawnCenter.x, pos.z - pawnCenter.z)
      const inside = !!pawnZone(pos.x, pos.z)
      const near = d < 18
      lamp.visible = counterLamp.visible = lanternGlow.visible = near
      if (near) {
        const s = now * 0.001
        lamp.intensity = 17 + Math.sin(s * 2.1) * 1.1
        lanternGlow.intensity = 5 + Math.sin(s * 6.5) * 0.7 + Math.sin(s * 11.3) * 0.35
      }
      root.visible = d < 18
      for (const { tag } of tags) tag.visible = inside
      // Gentle slow display shimmer on the selected hero gramophone is kept off the table
      // so hit targets remain static and grounded.
      for (const r of records) r.model.visible = d < 32
    },
    dispose() {
      const disposed = new Set()
      const drop = resource => {
        if (!resource || disposed.has(resource)) return
        disposed.add(resource)
        resource.dispose?.()
      }
      root.traverse(obj => {
        drop(obj.geometry)
        const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : []
        for (const m of mats) {
          drop(m.map)
          drop(m)
        }
      })
      drop(hitMat)
      scene.remove(root)
    }
  }
}
