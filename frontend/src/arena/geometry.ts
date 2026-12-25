import type { Block } from './view.ts'
import {
  SphereGeometry,
  CylinderGeometry,
  BoxGeometry,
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

// A low-detail silhouette for the wide shot saves detailed rails for close-ups.
export function distantChair() {
  return mergeGeometries([
    new BoxGeometry(0.72, 0.66, 0.13).rotateX(-0.14).translate(0, 0.24, -0.32),
    new BoxGeometry(0.72, 0.17, 0.65).translate(0, -0.025, 0.02),
  ])
}

function surface() {
  const positions: number[] = [],
    uv: number[] = [],
    colors: number[] = [],
    indices: number[] = []
  function strip(
    r: number,
    y: number,
    endR: number,
    endY: number,
    tint: string,
    start = 0,
    end = Math.PI * 2,
    repeat = 1,
    offset = 0,
    outer = false,
  ) {
    const steps = Math.ceil((end - start) * 24)
    const c = new Color(tint)
    for (let i = 0; i <= steps; i++) {
      const a = start + ((end - start) * i) / steps
      const j = positions.length / 3
      for (const [radius, height, v] of [
        [r, y, 0],
        [endR, endY, 1],
      ]) {
        positions.push(
          radius * Math.sin(a),
          height,
          outer ? 7 + radius * 0.82 * Math.cos(a) : radius * Math.cos(a),
        )
        colors.push(c.r, c.g, c.b)
        uv.push((i / steps) * repeat + offset, v)
      }
      if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1)
    }
  }
  function build() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(positions, 3))
    g.setAttribute('color', new Float32BufferAttribute(colors, 3))
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
    g.setIndex(indices)
    return g
  }
  return { strip, build }
}

// Derive each tread and its LED fascia from the same numbered rows as the chairs.
export function decks(blocks: Block[]) {
  const { strip, build } = surface()
  for (const block of blocks) {
    const rows = new Set(block.seats.map((s) => s.row_label))
    for (const row of rows) {
      const seats = block.seats.filter((s) => s.row_label === row)
      const a = seats.map((s) => Math.atan2(s.x, s.z))
      const r = Math.hypot(seats[0].x, seats[0].z)
      const left = Math.min(...a) - 0.48 / r,
        right = Math.max(...a) + 0.48 / r
      const y = seats[0].y - 0.55
      strip(r - 0.53, y, r + 0.53, y, '#29283c', left, right)
      strip(r - 0.53, 0, r - 0.53, y, '#191729', left, right)
      strip(r + 0.53, 0, r + 0.53, y, '#10101d', left, right)
      if (row === block.seats[0].row_label) {
        strip(r - 0.59, y - 0.13, r - 0.59, y - 0.06, block.color, left, right)
        strip(r - 0.85, y - 0.2, r - 0.59, y - 0.2, '#353044', left, right)
      }
      for (const side of [left, right]) {
        strip(r - 0.53, y + 0.01, r + 0.53, y + 0.01, '#e9d4b4', side - 0.02 / r, side + 0.02 / r)
      }
    }
  }
  return build()
}

export function terraces() {
  const walls = surface(),
    fans = surface()
  const ring = (r: number, y: number, r2: number, y2: number, c: string) =>
    walls.strip(r, y, r2, y2, c, 0, Math.PI * 2, 1, 0, true)
  ring(36, -0.1, 36, 13.7, '#151626')
  ring(35.98, 13.1, 35.98, 13.2, '#fff6d4')
  ring(35.98, 12.65, 35.98, 12.73, '#b49aff')
  for (let row = 0; row < 8; row++) {
    const r = 36 + row * 0.73,
      y = 13.7 + row * 0.61
    ring(r, y, r + 0.74, y, '#15162a')
    ring(r + 0.73, y, r + 0.73, y + 0.62, '#24233a')
    fans.strip(
      r + 0.12,
      y,
      r + 0.3,
      y + 1.62,
      row % 2 ? '#685273' : '#a699ad',
      0,
      Math.PI * 2,
      19 + (row % 3),
      row * 0.31,
      true,
    )
  }
  ring(41.85, 18.55, 41.85, 22, '#18172a')
  ring(41.8, 20, 41.8, 20.16, '#fff0e3')
  ring(41.8, 21.7, 41.8, 21.82, '#66c0ff')
  ring(41.85, 22, 40, 22, '#48465d')
  return { structure: walls.build(), people: fans.build() }
}

export function rafters() {
  const points: number[] = []
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24
    const p = (r: number, h: number) => [Math.sin(a) * r, h, 7 + Math.cos(a) * r * 0.82]
    for (let j = 4; j < 43; j++) {
      const y = 24 - j * 0.06
      points.push(
        ...p(j, y),
        ...p(j + 1, y - 0.06),
        ...p(j, y - 0.65),
        ...p(j + 1, y - 0.71),
        ...p(j, y - (j % 2) * 0.65),
        ...p(j + 1, y - 0.06 - ((j + 1) % 2) * 0.65),
      )
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(points, 3))
  return g
}

export function phones() {
  const points: number[] = []
  let seed = 511
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 1300; i++) {
    const a = random() * Math.PI * 2,
      row = Math.floor(random() * 8),
      r = 35.98 + row * 0.73
    points.push(Math.sin(a) * r, 14.7 + row * 0.61 + random() * 0.5, 7 + Math.cos(a) * r * 0.82)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(points, 3))
  return g
}

// Audience view only. One instanced mesh for the seated figures and one for
// the floor. Elliptical profiles keep the silhouettes light on mobile GPUs.
export function spectator(standing: boolean) {
  const parts: BufferGeometry[] = []
  const body = new SphereGeometry(1, 8, 5).scale(0.256, 0.36, 0.156).translate(0, 0.34, 0)
  const head = new SphereGeometry(1, 8, 6).scale(0.136, 0.178, 0.155).translate(0, 0.836, 0.03)
  const neck = new CylinderGeometry(0.082, 0.091, 0.23, 6).translate(0, 0.665, 0)
  parts.push(body, head, neck)
  for (const side of [-1, 1]) {
    parts.push(
      new CylinderGeometry(0.074, 0.059, 0.48, 6).rotateX(-0.24).translate(0.218 * side, 0.301, 0.053),
    )
    if (standing)
      parts.push(new CylinderGeometry(0.104, 0.066, 0.77, 6).translate(0.112 * side, -0.312, 0))
  }
  return mergeGeometries(parts)
}

// One atlas and one draw call for the focused block's row and seat labels.
export function plates(seats: Block['seats']) {
  const points: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  seats.forEach((s, i) => {
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const x = (u - 0.5) * 0.62,
        z = -0.19
      points.push(
        s.x + x * Math.cos(s.yaw) + z * Math.sin(s.yaw),
        s.y + 0.24 + v * 0.31,
        s.z - x * Math.sin(s.yaw) + z * Math.cos(s.yaw),
      )
      uv.push(((i % 8) + u) / 8, 1 - (Math.floor(i / 8) + 1 - v) / 10)
    }
    const j = 4 * i
    indices.push(j, j + 1, j + 2, j, j + 2, j + 3)
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  return g
}
