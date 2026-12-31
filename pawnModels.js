import * as T from 'three'
import {fairMaterial} from './fairFinish.js'

const std = (color, roughness = 0.5, metalness = 0.1, extra = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...extra })

function add(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const m = new T.Mesh(geo, mat)
  m.position.set(x, y, z)
  m.rotation.set(rx, ry, rz)
  m.castShadow = true
  m.receiveShadow = true
  parent.add(m)
  return m
}

function buildGramophone() {
  const g = new T.Group()
  const walnut = std(0x5d2e1b, 0.58, 0.06)
  const walnutDark = std(0x3a1c10, 0.68, 0.05)
  const brass = std(0xd7a542, 0.28, 0.88)
  const brassDeep = std(0x9f7126, 0.42, 0.82)
  const vinyl = std(0x16161a, 0.3, 0.18)
  const label = std(0x9b242c, 0.55, 0.08)
  const felt = std(0x185641, 0.92, 0.0)

  // Stepped wooden plinth
  add(g, new T.BoxGeometry(0.56, 0.06, 0.56), walnutDark, 0, 0.03, 0)
  add(g, new T.BoxGeometry(0.48, 0.16, 0.48), walnut, 0, 0.14, 0)
  add(g, new T.BoxGeometry(0.52, 0.04, 0.52), walnutDark, 0, 0.24, 0)
  // Decorative corner brass studs
  for (const sx of [-0.22, 0.22]) for (const sz of [-0.22, 0.22]) {
    add(g, new T.SphereGeometry(0.02, 8, 6), brass, sx, 0.14, sz)
  }
  // Front nameplate
  add(g, new T.BoxGeometry(0.14, 0.048, 0.015), brass, 0, 0.14, 0.246)
  // Hand crank on right side
  add(g, new T.CylinderGeometry(0.016, 0.016, 0.11, 10), brassDeep, 0.285, 0.14, 0, 0, 0, Math.PI / 2)
  add(g, new T.BoxGeometry(0.018, 0.09, 0.02), brass, 0.34, 0.18, 0)
  add(g, new T.CylinderGeometry(0.016, 0.018, 0.07, 10), walnutDark, 0.38, 0.215, 0, 0, 0, Math.PI / 2)
  // Turntable & vinyl record
  add(g, new T.CylinderGeometry(0.195, 0.205, 0.025, 28), felt, 0, 0.273, 0)
  add(g, new T.CylinderGeometry(0.185, 0.185, 0.014, 32), vinyl, 0, 0.292, 0)
  add(g, new T.CylinderGeometry(0.068, 0.068, 0.017, 24), label, 0, 0.294, 0)
  add(g, new T.CylinderGeometry(0.008, 0.008, 0.036, 10), brass, 0, 0.304, 0)
  // Tonearm pedestal & arm
  add(g, new T.CylinderGeometry(0.046, 0.058, 0.08, 16), brassDeep, -0.17, 0.29, -0.15)
  add(g, new T.CylinderGeometry(0.014, 0.014, 0.22, 10), brass, -0.09, 0.34, -0.09, 0, -Math.PI / 4, Math.PI / 2)
  add(g, new T.CylinderGeometry(0.03, 0.03, 0.018, 14), brass, -0.015, 0.325, -0.015, Math.PI / 2, 0.4, 0)
  // Curved goose-neck elbow & flared horn
  const curve = new T.CatmullRomCurve3([
    new T.Vector3(-0.17, 0.33, -0.15),
    new T.Vector3(-0.22, 0.48, -0.18),
    new T.Vector3(-0.16, 0.64, -0.12),
    new T.Vector3(-0.04, 0.72, -0.02)
  ])
  add(g, new T.TubeGeometry(curve, 18, 0.028, 12, false), brassDeep)
  const hornMat = std(0xe2b048, 0.24, 0.9, { side: T.DoubleSide })
  const hornPts = [
    new T.Vector2(0.026, 0),
    new T.Vector2(0.042, 0.08),
    new T.Vector2(0.075, 0.16),
    new T.Vector2(0.135, 0.24),
    new T.Vector2(0.22, 0.31),
    new T.Vector2(0.26, 0.34)
  ]
  const horn = add(g, new T.LatheGeometry(hornPts, 24), hornMat, -0.04, 0.72, -0.02, Math.PI * 0.43, 0, -Math.PI * 0.16)
  horn.rotation.order = 'YXZ'
  return g
}

function buildRotaryPhone() {
  const g = new T.Group()
  const bakelite = std(0x323542, 0.24, 0.22)
  const brass = std(0xd9a748, 0.3, 0.85)
  const dialFace = std(0xf2e3c0, 0.65, 0.04)
  const hole = std(0x191716, 0.8, 0.1)

  // Base plate & sculpted trapezoid housing
  add(g, new T.BoxGeometry(0.4, 0.045, 0.34), bakelite, 0, 0.022, 0)
  add(g, new T.BoxGeometry(0.36, 0.12, 0.26), bakelite, 0, 0.095, -0.02)
  // Sloped front housing
  add(g, new T.BoxGeometry(0.35, 0.11, 0.2), bakelite, 0, 0.082, 0.08, 0.56, 0, 0)
  // Twin cradle prongs
  for (const s of [-0.09, 0.09]) {
    add(g, new T.BoxGeometry(0.036, 0.085, 0.055), bakelite, s, 0.185, -0.04)
    add(g, new T.BoxGeometry(0.042, 0.024, 0.075), brass, s, 0.228, -0.04)
  }
  // Curved handset resting across prongs
  const handsetCurve = new T.CatmullRomCurve3([
    new T.Vector3(-0.21, 0.245, -0.04),
    new T.Vector3(-0.1, 0.29, -0.04),
    new T.Vector3(0.1, 0.29, -0.04),
    new T.Vector3(0.21, 0.245, -0.04)
  ])
  add(g, new T.TubeGeometry(handsetCurve, 16, 0.028, 12, false), bakelite)
  for (const s of [-1, 1]) {
    add(g, new T.CylinderGeometry(0.052, 0.038, 0.055, 16), bakelite, s * 0.21, 0.23, -0.04, 0, 0, s * 0.36)
    add(g, new T.CylinderGeometry(0.044, 0.044, 0.012, 16), brass, s * 0.22, 0.205, -0.04, 0, 0, s * 0.36)
  }
  // Tilted rotary dial assembly
  const dial = new T.Group()
  dial.position.set(0, 0.132, 0.118)
  dial.rotation.x = 0.85
  g.add(dial)
  add(dial, new T.CylinderGeometry(0.105, 0.112, 0.024, 24), brass, 0, 0, 0)
  add(dial, new T.CylinderGeometry(0.088, 0.088, 0.028, 24), dialFace, 0, 0.002, 0)
  add(dial, new T.CylinderGeometry(0.042, 0.042, 0.034, 20), std(0xb98d3c, 0.32, 0.82), 0, 0.005, 0)
  for (let i = 0; i < 10; i++) {
    const a = 0.55 + i * 0.48
    add(dial, new T.CylinderGeometry(0.012, 0.012, 0.016, 10), hole, Math.sin(a) * 0.068, 0.014, Math.cos(a) * 0.068)
  }
  // Brass finger stop
  add(dial, new T.BoxGeometry(0.018, 0.03, 0.055), brass, 0.062, 0.02, 0.055, 0, -0.6, 0)
  // Coiled cord hint at left side
  for (let i = 0; i < 6; i++) {
    add(g, new T.TorusGeometry(0.02, 0.006, 6, 12), bakelite, -0.19 - Math.sin(i * 0.6) * 0.015, 0.18 - i * 0.024, 0.03 + i * 0.015, 0.7, 0.3, 0)
  }
  return g
}

function buildTransistor() {
  const g = new T.Group()
  const walnut = std(0x6e3d21, 0.62, 0.06)
  const cream = std(0xf2e3c0, 0.55, 0.04)
  const chrome = std(0xd8dde2, 0.22, 0.9)
  const ink = std(0x23252c, 0.5, 0.2)
  const red = std(0xd6362d, 0.4, 0.12)

  // Cabinet
  add(g, new T.BoxGeometry(0.46, 0.28, 0.15), walnut, 0, 0.145, 0)
  add(g, new T.BoxGeometry(0.43, 0.25, 0.022), cream, 0, 0.145, 0.072)
  // Perforated speaker grille (left side)
  for (let i = 0; i < 7; i++) {
    add(g, new T.BoxGeometry(0.22, 0.01, 0.014), ink, -0.085, 0.075 + i * 0.022, 0.084)
  }
  // Tuning scale window (right side)
  add(g, new T.BoxGeometry(0.155, 0.115, 0.014), std(0x162930, 0.3, 0.15), 0.12, 0.175, 0.083)
  for (let i = 0; i < 6; i++) {
    add(g, new T.BoxGeometry(0.008, 0.022, 0.008), cream, 0.065 + i * 0.022, 0.17, 0.092)
  }
  add(g, new T.BoxGeometry(0.009, 0.086, 0.01), red, 0.138, 0.175, 0.094)
  // Two rotary knobs
  add(g, new T.CylinderGeometry(0.026, 0.028, 0.026, 16), chrome, 0.082, 0.076, 0.09, Math.PI / 2, 0, 0)
  add(g, new T.CylinderGeometry(0.02, 0.022, 0.024, 16), ink, 0.155, 0.076, 0.09, Math.PI / 2, 0, 0)
  // Bottom rubber feet
  for (const sx of [-0.17, 0.17]) add(g, new T.CylinderGeometry(0.022, 0.022, 0.018, 12), ink, sx, 0.009, 0)
  // Carry handle strap on top
  add(g, new T.BoxGeometry(0.024, 0.05, 0.028), chrome, -0.16, 0.305, 0)
  add(g, new T.BoxGeometry(0.024, 0.05, 0.028), chrome, 0.16, 0.305, 0)
  add(g, new T.BoxGeometry(0.34, 0.02, 0.032), ink, 0, 0.33, 0)
  // Telescopic chrome antenna
  add(g, new T.CylinderGeometry(0.005, 0.01, 0.38, 10), chrome, 0.25, 0.43, -0.04, 0, 0, -0.32)
  add(g, new T.SphereGeometry(0.012, 10, 8), chrome, 0.31, 0.61, -0.04)
  return g
}

function buildLantern() {
  const g = new T.Group()
  const brass = std(0xd09b3a, 0.3, 0.85)
  const copper = std(0x8e4b28, 0.46, 0.72)
  const glass = new T.MeshStandardMaterial({
    color: 0xffd27a,
    emissive: 0xff8b22,
    emissiveIntensity: 0.72,
    roughness: 0.2,
    metalness: 0.05,
    transparent: true,
    opacity: 0.82
  })
  const flame = new T.MeshBasicMaterial({ color: 0xfff0ad })

  // Oil reservoir base
  add(g, new T.CylinderGeometry(0.145, 0.165, 0.085, 22), copper, 0, 0.043, 0)
  add(g, new T.CylinderGeometry(0.115, 0.145, 0.05, 22), brass, 0, 0.105, 0)
  // Side fill cap & wick knob
  add(g, new T.CylinderGeometry(0.018, 0.02, 0.032, 10), brass, 0.115, 0.09, 0.05, 0, 0, -0.4)
  add(g, new T.CylinderGeometry(0.008, 0.008, 0.07, 8), brass, 0.1, 0.135, 0, 0, 0, Math.PI / 2)
  add(g, new T.CylinderGeometry(0.018, 0.018, 0.012, 12), brass, 0.14, 0.135, 0, 0, 0, Math.PI / 2)
  // Glowing glass globe
  const globe = add(g, new T.SphereGeometry(0.112, 18, 14), glass, 0, 0.275, 0)
  globe.scale.set(1, 1.15, 1)
  add(g, new T.ConeGeometry(0.024, 0.07, 10), flame, 0, 0.245, 0)
  // Lower & upper guard collars
  add(g, new T.CylinderGeometry(0.1, 0.1, 0.035, 18), brass, 0, 0.145, 0)
  add(g, new T.CylinderGeometry(0.105, 0.118, 0.04, 18), brass, 0, 0.415, 0)
  // Twin curved air tubes
  for (const s of [-1, 1]) {
    const tube = new T.CatmullRomCurve3([
      new T.Vector3(s * 0.125, 0.085, 0),
      new T.Vector3(s * 0.185, 0.24, 0),
      new T.Vector3(s * 0.165, 0.41, 0),
      new T.Vector3(s * 0.065, 0.47, 0)
    ])
    add(g, new T.TubeGeometry(tube, 14, 0.018, 10, false), copper)
  }
  // Chimney hood & bail handle
  add(g, new T.CylinderGeometry(0.056, 0.09, 0.095, 16), copper, 0, 0.475, 0)
  add(g, new T.CylinderGeometry(0.085, 0.115, 0.022, 16), brass, 0, 0.525, 0)
  const bail = new T.CatmullRomCurve3([
    new T.Vector3(-0.175, 0.36, 0),
    new T.Vector3(-0.14, 0.62, 0),
    new T.Vector3(0, 0.67, 0),
    new T.Vector3(0.14, 0.62, 0),
    new T.Vector3(0.175, 0.36, 0)
  ])
  add(g, new T.TubeGeometry(bail, 18, 0.008, 8, false), brass)
  return g
}

function buildFilmCamera() {
  const g = new T.Group()
  const leather = std(0x222026, 0.78, 0.06)
  const chrome = std(0xcfd4d9, 0.24, 0.88)
  const blackMetal = std(0x20232a, 0.36, 0.75)
  const lensGlass = std(0x2d6d8e, 0.12, 0.35, { emissive: 0x102836, emissiveIntensity: 0.4 })
  const red = std(0xc9352f, 0.4, 0.1)

  // Camera body + chrome top/bottom plates
  add(g, new T.BoxGeometry(0.4, 0.19, 0.16), leather, 0, 0.125, 0)
  add(g, new T.BoxGeometry(0.408, 0.045, 0.165), chrome, 0, 0.23, 0)
  add(g, new T.BoxGeometry(0.408, 0.028, 0.165), chrome, 0, 0.015, 0)
  // Rangefinder prism hump & viewfinder windows
  add(g, new T.BoxGeometry(0.12, 0.055, 0.11), chrome, 0, 0.275, -0.01)
  add(g, new T.BoxGeometry(0.065, 0.035, 0.02), lensGlass, -0.115, 0.23, 0.082)
  add(g, new T.BoxGeometry(0.032, 0.028, 0.02), lensGlass, 0.115, 0.23, 0.082)
  // Top dials & shutter button
  add(g, new T.CylinderGeometry(0.032, 0.034, 0.028, 16), chrome, -0.125, 0.265, 0)
  add(g, new T.CylinderGeometry(0.024, 0.026, 0.026, 16), chrome, 0.12, 0.265, 0)
  add(g, new T.CylinderGeometry(0.013, 0.013, 0.02, 12), red, 0.12, 0.285, 0)
  // Multi-ring lens barrel
  add(g, new T.CylinderGeometry(0.098, 0.104, 0.045, 24), chrome, 0, 0.125, 0.095, Math.PI / 2, 0, 0)
  add(g, new T.CylinderGeometry(0.088, 0.092, 0.085, 24), blackMetal, 0, 0.125, 0.145, Math.PI / 2, 0, 0)
  add(g, new T.CylinderGeometry(0.082, 0.082, 0.02, 24), chrome, 0, 0.125, 0.19, Math.PI / 2, 0, 0)
  add(g, new T.CylinderGeometry(0.068, 0.068, 0.016, 24), lensGlass, 0, 0.125, 0.195, Math.PI / 2, 0, 0)
  // Strap lugs
  for (const s of [-1, 1]) add(g, new T.TorusGeometry(0.018, 0.006, 6, 12), chrome, s * 0.21, 0.19, 0, 0, Math.PI / 2, 0)
  return g
}

function buildAlarmClock() {
  const g = new T.Group()
  const brass = std(0xd8a642, 0.26, 0.88)
  const copper = std(0x9a4b2b, 0.38, 0.65)
  const face = std(0xfaf0d2, 0.72, 0.04)
  const ink = std(0x1f2027, 0.6, 0.2)
  const red = std(0xc9352f, 0.45, 0.1)

  // Angled ball feet
  for (const s of [-1, 1]) {
    add(g, new T.CylinderGeometry(0.014, 0.016, 0.06, 10), brass, s * 0.105, 0.032, 0.015, 0, 0, s * 0.45)
    add(g, new T.SphereGeometry(0.022, 10, 8), brass, s * 0.12, 0.022, 0.015)
  }
  // Round case body
  add(g, new T.CylinderGeometry(0.15, 0.15, 0.1, 28), copper, 0, 0.185, 0, Math.PI / 2, 0, 0)
  add(g, new T.TorusGeometry(0.15, 0.018, 10, 28), brass, 0, 0.185, 0.048)
  add(g, new T.CylinderGeometry(0.138, 0.138, 0.014, 28), face, 0, 0.185, 0.05)
  // Clock hour ticks (no DOM canvas needed)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    const major = i % 3 === 0
    add(g, new T.BoxGeometry(major ? 0.013 : 0.008, major ? 0.026 : 0.016, 0.008), ink, Math.sin(a) * 0.11, 0.185 + Math.cos(a) * 0.11, 0.059, 0, 0, -a)
  }
  // Hands & center cap
  add(g, new T.BoxGeometry(0.014, 0.072, 0.008), ink, -0.018, 0.21, 0.063, 0, 0, 0.55)
  add(g, new T.BoxGeometry(0.01, 0.1, 0.008), ink, 0.032, 0.218, 0.065, 0, 0, -0.72)
  add(g, new T.BoxGeometry(0.006, 0.095, 0.006), red, 0, 0.145, 0.067, 0, 0, 0.2)
  add(g, new T.SphereGeometry(0.014, 10, 8), brass, 0, 0.185, 0.068)
  // Twin brass bells & striker hammer
  for (const s of [-1, 1]) {
    add(g, new T.CylinderGeometry(0.01, 0.01, 0.06, 8), brass, s * 0.105, 0.325, 0, 0, 0, -s * 0.55)
    add(g, new T.SphereGeometry(0.072, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), brass, s * 0.125, 0.34, 0, 0, 0, -s * 0.55)
  }
  add(g, new T.CylinderGeometry(0.008, 0.008, 0.09, 8), brass, 0, 0.36, 0)
  add(g, new T.SphereGeometry(0.02, 10, 8), brass, 0, 0.405, 0)
  add(g, new T.TorusGeometry(0.055, 0.009, 8, 18, Math.PI), brass, 0, 0.355, 0)
  return g
}

function buildBrassLock() {
  const g = new T.Group()
  const cushion = std(0x6e1f27, 0.92, 0.0)
  const brass = std(0xc99638, 0.34, 0.85)
  const brassDark = std(0x7c591f, 0.5, 0.78)
  const iron = std(0x464b52, 0.42, 0.78)

  // Velvet cushion base
  add(g, new T.BoxGeometry(0.42, 0.05, 0.34), cushion, 0, 0.025, 0)
  // Padlock group leaning slightly for display
  const lock = new T.Group()
  lock.position.set(-0.07, 0.135, 0.01)
  lock.rotation.set(-0.35, 0.18, 0)
  g.add(lock)
  add(lock, new T.BoxGeometry(0.2, 0.16, 0.072), brass, 0, 0, 0)
  add(lock, new T.BoxGeometry(0.21, 0.022, 0.078), brassDark, 0, 0.068, 0)
  add(lock, new T.BoxGeometry(0.21, 0.022, 0.078), brassDark, 0, -0.068, 0)
  for (const sx of [-0.075, 0.075]) for (const sy of [-0.04, 0.04]) {
    add(lock, new T.SphereGeometry(0.011, 8, 6), brassDark, sx, sy, 0.038)
  }
  // Keyhole plate
  add(lock, new T.CylinderGeometry(0.028, 0.028, 0.014, 14), brassDark, 0, -0.005, 0.038, Math.PI / 2, 0, 0)
  add(lock, new T.BoxGeometry(0.012, 0.032, 0.018), std(0x161414, 0.9, 0), 0, -0.014, 0.041)
  // Steel shackle arch
  add(lock, new T.TorusGeometry(0.062, 0.017, 10, 20, Math.PI), iron, 0, 0.088, 0)
  for (const s of [-1, 1]) add(lock, new T.CylinderGeometry(0.017, 0.017, 0.042, 10), iron, s * 0.062, 0.075, 0)

  // Ornate skeleton key resting alongside
  const key = new T.Group()
  key.position.set(0.115, 0.066, 0.02)
  key.rotation.set(Math.PI / 2, 0, -0.35)
  g.add(key)
  add(key, new T.CylinderGeometry(0.01, 0.01, 0.19, 10), brass, 0, 0, 0)
  add(key, new T.TorusGeometry(0.034, 0.01, 8, 16), brass, 0, 0.11, 0)
  add(key, new T.BoxGeometry(0.048, 0.038, 0.012), brassDark, 0.024, -0.075, 0)
  add(key, new T.BoxGeometry(0.018, 0.018, 0.014), std(0x161414, 0.9, 0), 0.03, -0.075, 0)
  return g
}

function buildSandook() {
  const g = new T.Group()
  const tealSteel = std(0x284e4b, 0.56, 0.55)
  const trim = std(0xc6933c, 0.36, 0.82)
  const darkMetal = std(0x2c2a29, 0.5, 0.72)

  // Main trunk box + slightly overhanging lid
  add(g, new T.BoxGeometry(1.06, 0.44, 0.62), tealSteel, 0, 0.25, 0)
  add(g, new T.BoxGeometry(1.1, 0.12, 0.66), tealSteel, 0, 0.52, 0)
  // Bottom corner feet
  for (const sx of [-0.48, 0.48]) for (const sz of [-0.26, 0.26]) {
    add(g, new T.BoxGeometry(0.11, 0.035, 0.11), darkMetal, sx, 0.017, sz)
  }
  // Vertical brass reinforcing bands
  for (const sx of [-0.42, -0.14, 0.14, 0.42]) {
    add(g, new T.BoxGeometry(0.055, 0.56, 0.676), trim, sx, 0.31, 0)
  }
  // Horizontal lid seam trim
  add(g, new T.BoxGeometry(1.115, 0.03, 0.675), darkMetal, 0, 0.468, 0)
  // Front brass hasp latch & lock ring
  add(g, new T.BoxGeometry(0.14, 0.15, 0.03), trim, 0, 0.43, 0.335)
  add(g, new T.CylinderGeometry(0.025, 0.025, 0.04, 12), darkMetal, 0, 0.39, 0.348, Math.PI / 2, 0, 0)
  // Side carry handles
  for (const s of [-1, 1]) {
    add(g, new T.BoxGeometry(0.03, 0.075, 0.22), darkMetal, s * 0.545, 0.32, 0)
    add(g, new T.TorusGeometry(0.072, 0.014, 8, 16, Math.PI), trim, s * 0.56, 0.295, 0, Math.PI, Math.PI / 2, 0)
  }
  // Rivet dots on lid front
  for (let i = -4; i <= 4; i++) {
    add(g, new T.SphereGeometry(0.012, 8, 6), trim, i * 0.12, 0.52, 0.336)
  }
  return g
}

const builders = {
  gramophone: buildGramophone,
  'rotary-phone': buildRotaryPhone,
  transistor: buildTransistor,
  lantern: buildLantern,
  'film-camera': buildFilmCamera,
  'alarm-clock': buildAlarmClock,
  'brass-lock': buildBrassLock,
  sandook: buildSandook
}

export function buildAntiqueModel(id) {
  const build = builders[id]
  if (!build) throw new Error(`Unknown antique id: ${id}`)
  const group = build()
  // One grain map per wooden antique, shared across its plinth or cabinet.
  if(id==='gramophone'||id==='transistor'){
    const grain=fairMaterial(true)
    group.traverse(obj=>{
      const m=obj.material
      if(m && [0x5d2e1b,0x3a1c10,0x6e3d21].includes(m.color.getHex()))m.map=grain.map
    })
    grain.dispose()
  }
  group.name = `antique:${id}`
  return group
}

// Centers the model around (0, 0, 0) for crisp framing inside the 3D inspector.
export function buildNormalizedModel(id) {
  const inner = buildAntiqueModel(id)
  const wrapper = new T.Group()
  wrapper.add(inner)
  wrapper.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(inner)
  const size = box.getSize(new T.Vector3())
  const center = box.getCenter(new T.Vector3())
  inner.position.sub(center)
  const radius = Math.max(0.25, size.length() * 0.5)
  return { group: wrapper, size, radius }
}
