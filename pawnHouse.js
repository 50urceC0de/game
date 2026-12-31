// East-facing walk-in Pawn Shop in Purani Gali at (25, -8).
// Keep the central doorway and aisle clear so players can inspect every antique shelf.
export function furnishPawnShop({ box, ball, disc, wall, bricks, wood=box, painted=box }) {
  const teak = 0x4f2a19
  const teakDark = 0x2d170e
  const trim = 0xdba549
  const burgundy = 0x6f1f27
  const emerald = 0x194d42
  const iron = 0x2b2d33
  const awningA = 0x5c1a22
  const awningB = 0xd7a855

  function solid(x, z, w, d, h) {
    bricks(x, h / 2, z, w, h, d)
    wall(x, z, w, d, h)
  }

  // Outer walls (7m wide × 7.8m deep around x=25, z=-8)
  solid(21.65, -8, 0.3, 7.8, 4.2) // Back (west) wall
  solid(25, -11.75, 7, 0.3, 4.2) // North wall
  solid(25, -4.25, 7, 0.3, 4.2) // South wall

  // Front (east) wall with wide 2.6m central doorway (z: -9.3 .. -6.7)
  for (const s of [-1, 1]) {
    solid(28.35, -8 + s * 2.55, 0.3, 2.5, 4.2)
    // Door jambs and swung-open wooden doors
    wood(teak, 28.5, 1.4, -8 + s * 1.32, 0.22, 2.8, 0.16)
    wood(emerald, 29.02, 1.38, -8 + s * 1.46, 1.05, 2.65, 0.1)
    for (const y of [0.35, 1.35, 2.4]) wood(teakDark, 29.02, y, -8 + s * 1.46, 1.07, 0.1, 0.13)
    ball(trim, 29.42, 1.32, -8 + s * 1.38, 0.1, 0.1, 0.1)
    // Display windows with brass grille bars
    wood(teakDark, 28.52, 1.72, -8 + s * 2.52, 0.12, 1.46, 1.24)
    for (let i = -2; i <= 2; i++) box(trim, 28.59, 1.72, -8 + s * 2.52 + i * 0.23, 0.04, 1.36, 0.035)
    box(trim, 28.56, 2.5, -8 + s * 2.52, 0.36, 0.1, 1.48)
  }
  // Lintel above doorway (visual only, no wall collider)
  wood(teak, 28.35, 3.5, -8, 0.34, 1.4, 2.74)
  box(trim, 28.54, 2.84, -8, 0.12, 0.12, 2.82)

  // Striped vintage awning overhanging Purani Gali
  for (let k = 0; k < 9; k++) {
    painted(k % 2 ? awningA : awningB, 29.22, 3.12, -8 + (k - 4) * 0.72, 1.65, 0.14, 0.72, -0.19)
  }
  for (const s of [-1, 1]) {
    disc(iron, 29.88, 1.5, -8 + s * 2.85, 0.08, 3.0, 0.08)
  }

  // Roof & dark plank floor + crimson carpet runner
  box(0x3f2c22, 25, 4.2, -8, 7.3, 0.26, 8.2)
  wood(teakDark, 25, 4.02, -8, 6.6, 0.1, 7.3)
  // Stagger plank hues and leave fine dark seams.
  box(teakDark, 25, 0.032, -8, 6.6, 0.064, 7.3)
  for(let i=0;i<20;i++){
    wood([0x865139,0x744631,0x80503a][i%3],25,.061,-11.4675+i*.365,6.6,.018,.358)
  }
  box(burgundy, 25.55, 0.076, -8, 4.4, 0.018, 2.2)
  for (const s of [-1, 1]) {
    box(trim, 25.55, 0.088, -8 + s * 0.98, 4.3, 0.01, 0.05)
    box(emerald, 25.55, 0.089, -8 + s * 0.88, 4.18, 0.01, 0.04)
  }

  // Repeating inlaid diamonds along the runner.
  for(let i=-2;i<=2;i++){
    const x=25.55+i*.79
    box(0xcd8940,x,.09,-8,.49,.008,.49,0,Math.PI/4)
    box(emerald,x,.096,-8,.39,.008,.39,0,Math.PI/4)
    box(0xe9bb75,x,.102,-8,.19,.008,.19,0,Math.PI/4)
    for(const side of [-1,1])box(trim,x,.09,-8+side*.6,.11,.009,.11,0,Math.PI/4)
  }

  // Back-wall wooden display counter (hero shelf: gramophone, rotary phone, film camera)
  wood(teak, 22.85, 0.42, -8, 1.0, 0.84, 4.8)
  wood(teakDark, 22.85, 0.86, -8, 1.08, 0.045, 4.92)
  box(burgundy, 22.85, 0.885, -8, 0.84, 0.012, 4.56)

  for(let i=-2;i<=2;i++){
    const z=-8+i*.96
    for(const y of [.29,.61]){
      wood(teakDark,23.365,y,z,.04,.31,.89)
      wood(0x824623,23.39,y,z,.04,.275,.84)
      box(trim,23.43,y,z,.05,.045,.22)
    }
  }
  wall(22.85, -8, 1.04, 4.86, 0.92)

  // Framed velvet backdrop on the west wall behind the counter
  wood(teakDark, 21.86, 2.05, -8, 0.12, 2.1, 4.9)
  box(emerald, 21.92, 2.05, -8, 0.05, 1.88, 4.66)
  for (const s of [-1, 1]) {
    box(trim, 21.95, 2.05 + s * 0.96, -8, 0.04, 0.06, 4.72)
  }

  // North wall display cabinet (transistor radio, alarm clock, brass laltain)
  wood(teak, 25.25, 0.42, -11.05, 3.8, 0.84, 0.84)
  wood(teakDark, 25.25, 0.86, -11.05, 3.9, 0.045, 0.9)
  box(emerald, 25.25, 0.885, -11.05, 3.62, 0.012, 0.66)
  for (let i = -1; i <= 1; i++) box(trim, 25.25 + i * 1.15, 0.44, -10.62, 0.05, 0.68, 0.04)
  wall(25.25, -11.05, 3.86, 0.88, 0.92)

  // South wall low display pedestal (brass lock & key) + floor space for vintage sandook
  wood(teak, 24.3, 0.39, -4.95, 1.75, 0.78, 0.82)
  wood(teakDark, 24.3, 0.8, -4.95, 1.84, 0.045, 0.88)
  box(burgundy, 24.3, 0.825, -4.95, 1.56, 0.012, 0.62)
  wall(24.3, -4.95, 1.8, 0.86, 0.86)
  // Sandook footprint collider matching its placement at (26.25, -5.08)
  wall(26.25, -5.08, 1.14, 0.72, 0.64)

  // Hanging antique brass chandelier lamp (cord + shade + glowing bulb)
  disc(iron, 25.0, 3.45, -8, 0.05, 1.1, 0.05)
  disc(trim, 25.0, 2.95, -8, 0.68, 0.16, 0.68)
  ball(0xffd98a, 25.0, 2.82, -8, 0.24, 0.24, 0.24)
  // Hanging warm bulb above back hero counter
  disc(iron, 22.95, 3.3, -8, 0.04, 1.4, 0.04)
  disc(trim, 22.95, 2.66, -8, 0.42, 0.12, 0.42)
  ball(0xffcf70, 22.95, 2.55, -8, 0.18, 0.18, 0.18)

  // Exterior brass hanging sign posts / antique wall sconces flanking entrance
  for (const s of [-1, 1]) {
    box(iron, 28.58, 2.38, -8 + s * 1.55, 0.12, 0.22, 0.12)
    ball(0xffcf70, 28.66, 2.38, -8 + s * 1.55, 0.18, 0.22, 0.18)
  }
}

export function pawnZone(x, z) {
  if (x < 21.65 || x > 28.35 || z < -11.75 || z > -4.25) return null
  return 'browse'
}
