import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { audiencePosition, blocksFor, tiersFor, framing, shade } from '../src/arena/view.ts'
import { chair, terraces, distantChair, decks, plates, spectator } from '../src/arena/geometry.ts'
import { mapVenue } from '../src/model.ts'

const layout = {
  sections: [
    { kind: 'STANDING', name: 'Floor', id: 10, x: 0, z: 3 },
    { name: 'West', id: 12 },
  ],
  seats: [
    { id: 10, section_id: 12, row_label: 'B', seat_number: 6, x: -9, y: 1.23, z: -4 },
    { id: 11, section_id: 12, row_label: 'D', seat_number: 9, x: 0.5, y: 2.59, z: 11 },
  ],
}
const arena = mapVenue(layout, { seats: [], zones: [] })

test('audience preview uses the last seat and remains stable across availability changes', () => {
  const before = audiencePosition(arena, ['s11', 's10'])
  assert.deepEqual(before, { x: -9, y: 2.25, z: -4, label: 'West · B6' })
  const changed = mapVenue(layout, { seats: [{ seat_id: 10, status: 'AVAILABLE' }], zones: [] })
  assert.deepEqual(audiencePosition(changed, ['s10']), before)
  assert.equal(audiencePosition(arena, []).z, 11)
})
test('standing preview uses the section centre even if a seat has the same numeric id', () => {
  assert.deepEqual(audiencePosition(arena, ['z10']), { x: 0, y: 1.69, z: 3, label: 'Floor' })
})
test('chair and tier meshes contain finite vertices within the rendering budget', () => {
  const { structure, people } = terraces()
  for (const mesh of [chair(), structure, people]) {
    assert.ok(mesh.attributes.position.array.every(Number.isFinite))
    assert.ok(mesh.attributes.position.count > 50)
  }
  assert.ok(chair().attributes.position.count / 3 < 450)
})
test('stage is a self-contained glTF 2 binary within the mobile asset budget', () => {
  const file = readFileSync(new URL('../src/arena/concert-stage-light.glb', import.meta.url))
  assert.equal(file.toString('ascii', 0, 4), 'glTF')
  assert.equal(file.readUInt32LE(4), 2)
  assert.equal(file.readUInt32LE(8), file.length)
  assert.ok(file.length < 2400000)
  const gltf = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)))
  assert.ok([...gltf.images, ...gltf.buffers].every((resource) => !resource.uri))
  const triangles = gltf.meshes
    .flatMap((m) => m.primitives)
    .reduce((sum, p) => sum + gltf.accessors[p.indices ?? p.attributes.POSITION].count / 3, 0)
  assert.ok(triangles > 30000 && triangles < 40000)
})

const expanded = {
  sections: [
    { id: 10, kind: 'STANDING', name: 'Floor', x: 0, z: 4, width: 16, depth: 8 },
    { id: 13, name: 'Premium 201' },
    { id: 14, name: 'Premium 202' },
  ],
  seats: [1, 2, 3, 4].map((id, i) => ({
    id,
    section_id: i < 2 ? 13 : 14,
    row_label: 'C',
    seat_number: id,
    x: i - 2,
    y: 4.9,
    z: 20,
    yaw: Math.PI,
  })),
}
const demo = mapVenue(expanded, {
  seats: [
    { seat_id: 4, status: 'SOLD', price_minor: 10 },
    { seat_id: 3, status: 'RESERVED', price_minor: 15 },
    { seat_id: 1, status: 'AVAILABLE', price_minor: 30 },
    { seat_id: 2, status: 'AVAILABLE', price_minor: 20 },
  ],
  zones: [{ section_id: 10, available: 34, price_minor: 50 }],
})

test('tiers count only available stock and use the cheapest available price', () => {
  const blocks = blocksFor(demo)
  const [premium, floor] = tiersFor(blocks)
  assert.equal(premium.name, 'Premium')
  assert.equal(premium.blocks.length, 2)
  assert.equal(premium.price, 20)
  assert.equal(premium.available, 2)
  assert.equal(floor.name, 'General admission')
  assert.equal(floor.available, 34)
  assert.deepEqual(
    blocks.flatMap((b) => b.seats.map((s) => s.key)),
    ['s1', 's2', 's3', 's4'],
  )
  assert.equal(new Set(demo.seats.map((s) => shade(s, ['s2']))).size, 4)
})
test('section framing uses real centres and increases camera distance for narrow screens', () => {
  const [first, second, floor] = blocksFor(demo)
  assert.deepEqual(framing(first, 1.5).target, [-1.5, 4.9, 20])
  assert.deepEqual(framing(second, 1.5).target, [0.5, 4.9, 20])
  assert.deepEqual(framing(floor, 1).target, [0, 0, 4])
  assert.ok(framing(undefined, 0.6).distance > framing(undefined, 2).distance)
  assert.ok(framing(floor, 0.6).distance > framing(floor, 2).distance)
  assert.equal(audiencePosition(demo, [first.anchor.key]).y, first.anchor.y + 1.02)
})
test('overview chairs stay lightweight and one number plate is created per focused seat', () => {
  const blocks = blocksFor(demo)
  assert.equal(distantChair().index.count / 3, 24)
  assert.equal(plates(blocks[0].seats).index.count, blocks[0].seats.length * 6)
  for (const geometry of [decks(blocks), plates(blocks[0].seats), spectator(true), spectator(false)]) {
    assert.ok(geometry.attributes.position.array.every(Number.isFinite))
    assert.ok(geometry.attributes.position.count > 0)
  }
})
