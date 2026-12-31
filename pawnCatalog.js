// Purani Gali Pawn Shop antique catalog (browse & 3D inspect only — no currency/buying yet).
export const pawnCenter = { x: 25, z: -8 }

export const pawnItems = [
  {
    id: 'gramophone',
    name: 'Brass Gramophone',
    era: '1968',
    category: 'Music',
    condition: 'Working',
    price: 14500,
    description: 'Hand-crank mahogany tabletop player with a flared hammered brass horn and original felt platter.',
    slot: { x: 22.85, y: 0.88, z: -8.0, rotY: Math.PI / 2, scale: 0.92, hitRadius: 0.56, hitHeight: 1.05 }
  },
  {
    id: 'rotary-phone',
    name: 'Rotary Telephone',
    era: '1979',
    category: 'Telecom',
    condition: 'Restored',
    price: 6200,
    description: 'Heavy black bakelite desk phone with crisp brass bell chime and classic spring-return finger dial.',
    slot: { x: 22.85, y: 0.88, z: -9.55, rotY: Math.PI / 2 - 0.22, scale: 1.08, hitRadius: 0.44, hitHeight: 0.52 }
  },
  {
    id: 'film-camera',
    name: 'Classic Film Camera',
    era: '1974',
    category: 'Camera',
    condition: 'Mint',
    price: 9500,
    description: 'Mechanical 35mm rangefinder wrapped in pebble leatherette with multi-coated glass optics.',
    slot: { x: 22.85, y: 0.88, z: -6.45, rotY: Math.PI / 2 + 0.2, scale: 1.15, hitRadius: 0.42, hitHeight: 0.48 }
  },
  {
    id: 'transistor',
    name: 'Transistor Radio',
    era: '1982',
    category: 'Audio',
    condition: 'Working',
    price: 3800,
    description: 'Portable walnut-and-cream MW/SW radio with telescoping chrome aerial and glowing red tuning needle.',
    slot: { x: 24.1, y: 0.88, z: -11.05, rotY: 0.14, scale: 1.0, hitRadius: 0.44, hitHeight: 0.62 }
  },
  {
    id: 'alarm-clock',
    name: 'Twin-Bell Alarm Clock',
    era: '1971',
    category: 'Timepiece',
    condition: 'Restored',
    price: 4100,
    description: 'Wind-up brass desk clock with echoing twin bells, radium-style markers, and sturdy ball feet.',
    slot: { x: 25.25, y: 0.88, z: -11.05, rotY: 0, scale: 1.08, hitRadius: 0.36, hitHeight: 0.56 }
  },
  {
    id: 'lantern',
    name: 'Brass Laltain',
    era: '1965',
    category: 'Lighting',
    condition: 'Patina',
    price: 2400,
    description: 'Old kerosene hurricane lantern with fluted brass hood, twin air tubes, and warm amber glass.',
    slot: { x: 26.4, y: 0.88, z: -11.05, rotY: -0.18, scale: 0.96, hitRadius: 0.38, hitHeight: 0.72 }
  },
  {
    id: 'brass-lock',
    name: 'Brass Lock & Key',
    era: '1958',
    category: 'Hardware',
    condition: 'Patina',
    price: 1800,
    description: 'Hand-forged heavy padlock with riveted keyhole guard, paired with its original skeleton key.',
    slot: { x: 24.3, y: 0.82, z: -4.95, rotY: Math.PI + 0.25, scale: 1.15, hitRadius: 0.4, hitHeight: 0.52 }
  },
  {
    id: 'sandook',
    name: 'Vintage Sandook',
    era: '1962',
    category: 'Storage',
    condition: 'Patina',
    price: 7900,
    description: 'Rivet-bound painted steel trunk with corner brass caps, side handles, and front hasp latch.',
    slot: { x: 26.25, y: 0.07, z: -5.08, rotY: Math.PI - 0.12, scale: 1.0, hitRadius: 0.78, hitHeight: 0.72 }
  }
]

export function formatPrice(price) {
  return '₹' + Number(price).toLocaleString('en-IN')
}
