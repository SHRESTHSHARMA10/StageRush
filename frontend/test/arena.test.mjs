import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { audiencePosition } from '../src/arena/view.ts'
import { chair, terraces } from '../src/arena/geometry.ts'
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
