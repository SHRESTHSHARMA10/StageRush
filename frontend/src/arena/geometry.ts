import {
  BufferGeometry,
  Float32BufferAttribute,
  Color,
  CatmullRomCurve3,
  Vector3,
  TubeGeometry,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// A single instance per API seat. Local +Z is the direction of the spectator.
export function chair() {
  const back = new RoundedBoxGeometry(0.68, 0.69, 0.13, 1, 0.064)
    .rotateX(-0.14)
    .translate(0, 0.25, -0.32)
  const pad = new RoundedBoxGeometry(0.68, 0.15, 0.6, 1, 0.07).translate(0, -0.025, 0.02)
  const parts: BufferGeometry[] = [back, pad]
  for (const side of [-0.37, 0.37]) {
    const rail = new CatmullRomCurve3(
      [
        [side, -0.54, 0.1],
        [side, 0.12, 0.12],
        [side, 0.18, 0.07],
        [side, 0.18, -0.3],
      ].map(([x, y, z]) => new Vector3(x, y, z)),
    )
    parts.push(new TubeGeometry(rail, 8, 0.035, 5).toNonIndexed())
  }
  return mergeGeometries(parts)
}

// Curved continuous rows with a squarer footprint on the lower bowl.
export function terraces() {
  const positions: number[] = [],
    uv: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  function ring(r: number, y: number, r2: number, y2: number, tint: string, repeat = 1, offset = 0) {
    const c = new Color(tint)
    for (let i = 0; i <= 128; i++) {
      const a = (i * Math.PI) / 64
      const curve = (n: number) => Math.sign(n) * Math.abs(n) ** 0.76
      const j = positions.length / 3
      for (const [radius, height, v] of [
        [r, y, 0],
        [r2, y2, 1],
      ]) {
        positions.push(radius * curve(Math.sin(a)), height, (radius + 1.4) * curve(Math.cos(a)))
        colors.push(c.r, c.g, c.b)
        uv.push((i / 128) * repeat + offset, v)
      }
      if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1)
    }
  }
  ring(12.4, -0.2, 12.4, 3.6, '#151324')
  for (let deck = 0; deck < 2; deck++) {
    const base = 12.4 + deck * 4.65,
      height = 3.6 + deck * 5.35
    ring(base, height - 0.78, base, height, '#24203a')
    ring(base - 0.02, height - 0.67, base - 0.02, height - 0.61, '#ff5882')
    ring(base - 0.02, height - 0.12, base - 0.02, height - 0.06, '#98eeff')
    for (let row = 0; row < 9; row++) {
      const r = base + row * 0.52,
        y = height + 0.5 * row
      ring(r, y, r + 0.52, y, '#151126')
      ring(r + 0.52, y, r + 0.52, y + 0.5, '#25203b')
    }
  }
  ring(21.76, 13.45, 21.76, 17, '#18172a')
  ring(21.74, 14, 21.74, 14.1, '#fff6e9')
  const build = () => {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(positions, 3))
    g.setAttribute('color', new Float32BufferAttribute(colors, 3))
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    g.setIndex(indices.slice())
    positions.length = colors.length = uv.length = indices.length = 0
    return g
  }
  const structure = build()
  for (let row = 0; row < 18; row++) {
    const deck = Math.floor(row / 9),
      r = 12.65 + row * 0.52,
      y = 3.6 + row * 0.5 + deck * 0.85
    ring(r, y, r + 0.22, y + 1.48, deck ? '#ccbaff' : '#fff3f9', 10 + (row % 3), row * 0.24)
  }
  return { structure, people: build() }
}

// The roof only appears inside the bowl, so it cannot obscure picking.
export function rafters() {
  const points: number[] = []
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16
    const p = (r: number, h: number) => [Math.cos(a) * r, h, Math.sin(a) * r]
    for (let j = 3; j < 28; j++) {
      const y = 18 - j * 0.06
      points.push(
        ...p(j, y),
        ...p(j + 1, y - 0.06),
        ...p(j, y - 0.7),
        ...p(j + 1, y - 0.76),
        ...p(j, y - (j % 2) * 0.7),
        ...p(j + 1, y - 0.06 - ((j + 1) % 2) * 0.7),
      )
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(points, 3))
  return g
}

// One draw call for scattered phone lights along the audience tiers.
export function phones() {
  const points: number[] = []
  let seed = 511
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 850; i++) {
    const a = random() * Math.PI * 2,
      row = Math.floor(random() * 18)
    const curve = (n: number) => Math.sign(n) * Math.abs(n) ** 0.76
    const r = 12.48 + row * 0.52
    points.push(
      curve(Math.sin(a)) * r,
      4.19 + row * 0.5 + Math.floor(row / 9) * 0.85 + random() * 0.35,
      curve(Math.cos(a)) * (r + 1.4),
    )
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(points, 3))
  return geometry
}
