import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { pawnItems, formatPrice } from './pawnCatalog.js'
import { pawnZone } from './pawnHouse.js'
import { buildAntiqueModel, buildNormalizedModel } from './pawnModels.js'
import { pawnShop } from './pawnShop.js'
import { buildTown, canStep, places } from './mohalla.js'
import { clear, navigatorFor } from './navigation.js'

test('pawn catalog has unique browse-only antique items with INR prices', () => {
  assert.ok(pawnItems.length >= 6)
  const ids = new Set(pawnItems.map(item => item.id))
  assert.equal(ids.size, pawnItems.length)
  for (const item of pawnItems) {
    assert.ok(item.name && item.era && item.category && item.condition && item.description)
    assert.ok(Number.isInteger(item.price) && item.price > 0)
    assert.ok(formatPrice(item.price).startsWith('₹'))
    assert.equal(pawnZone(item.slot.x, item.slot.z), 'browse', item.id)
  }
  assert.equal(formatPrice(14500), '₹14,500')
})

test('all procedural antique 3D models have finite geometry and center cleanly', () => {
  for (const item of pawnItems) {
    const model = buildAntiqueModel(item.id)
    let meshes = 0
    model.traverse(obj => {
      if (!obj.isMesh) return
      meshes++
      const pos = obj.geometry.attributes.position
      assert.ok(pos && pos.count > 0)
      assert.ok(pos.array.every(Number.isFinite), item.id)
    })
    assert.ok(meshes >= 4, item.id)

    const { group, size, radius } = buildNormalizedModel(item.id)
    const box = new T.Box3().setFromObject(group)
    const center = box.getCenter(new T.Vector3())
    assert.ok(center.length() < 1e-4, item.id)
    assert.ok(radius > 0 && size.x > 0 && size.y > 0 && size.z > 0, item.id)
  }
  assert.throws(() => buildAntiqueModel('non-existent'))
})

test('Pawn Shop doorway is reachable from Purani Gali and shelves collide properly', () => {
  const { walls } = buildTown()
  const goal = places.findIndex(p => p[0] === 'Pawn Shop')
  assert.ok(goal >= 11)
  assert.ok(navigatorFor(walls)([0, 9], goal).length > 1)
  // Straight walk from arrival outside entrance right into shop aisle
  assert.ok(clear(walls, places[goal].slice(4), [24.2, -8]))
  // Solid outer walls and interior counters block walking through antiques
  assert.equal(canStep(walls, 21.65, -8, 0.08), false)
  assert.equal(canStep(walls, 22.85, -8, 0.08), false)
  assert.equal(canStep(walls, 25.25, -11.05, 0.08), false)
  assert.equal(canStep(walls, 26.25, -5.08, 0.08), false)
  assert.equal(pawnZone(30, -8), null)
  assert.equal(pawnZone(25, -8), 'browse')
  assert.deepEqual(buildTown(false).walls, walls)
})

test('pawnShop status reports nearest item and raycast picks every antique from center', () => {
  const scene = new T.Scene()
  const shop = pawnShop(scene)
  try {
    assert.equal(shop.status(new T.Vector3(30, 0.08, -8)), null)
    const nearGramo = shop.status(new T.Vector3(24.0, 0.08, -8.0))
    assert.equal(nearGramo.zone, 'browse')
    assert.equal(nearGramo.nearby?.id, 'gramophone')

    const camera = new T.PerspectiveCamera(59, 1.6, 0.12, 240)
    camera.position.set(25.0, 1.5, -8.0)
    for (const item of pawnItems) {
      const target = new T.Vector3(item.slot.x, item.slot.y + item.slot.hitHeight * 0.5, item.slot.z)
      camera.lookAt(target)
      camera.updateMatrixWorld()
      const picked = shop.pick(camera, 0, 0, 800, 500)
      assert.equal(picked?.id, item.id, `Expected to pick ${item.id}`)
    }
    // Looking straight up at ceiling misses all items
    camera.lookAt(25.0, 4.0, -8.0)
    camera.updateMatrixWorld()
    assert.equal(shop.pick(camera, 0, 0, 800, 500), null)

    shop.animate(1000, new T.Vector3(25.0, 0.08, -8.0))
    shop.animate(1000, new T.Vector3(0, 0.08, 40))
  } finally {
    shop.dispose()
  }
  assert.equal(scene.children.length, 0)
})
