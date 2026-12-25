import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, Object3D } from 'three'
import { spectator } from './geometry'
import type { Arena } from '../model'

type Figure = { x: number; y: number; z: number; angle: number; height: number; color: string }

function Fans({ people, standing = false }: { people: Figure[]; standing?: boolean }) {
  const shape = useMemo(() => spectator(standing), [standing])
  const mesh = useRef<InstancedMesh>(null!)
  useEffect(() => () => shape.dispose(), [shape])
  useLayoutEffect(() => {
    const dummy = new Object3D()
    people.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z)
      dummy.rotation.y = p.angle
      dummy.scale.set(1, p.height, 1)
      dummy.updateMatrix()
      mesh.current.setMatrixAt(i, dummy.matrix)
      mesh.current.setColorAt(i, new Color(p.color))
    })
    mesh.current.instanceMatrix.needsUpdate = true
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [people])
  return (
    <instancedMesh ref={mesh} args={[shape, undefined, people.length]}>
      <meshStandardMaterial roughness={0.9} />
    </instancedMesh>
  )
}

export function Audience({ arena, eye }: { arena: Arena; eye: string }) {
  const { seated, standing, lights } = useMemo(() => {
    const seated: Figure[] = [],
      standing: Figure[] = [],
      points: number[] = []
    const at = arena.seats.find((s) => s.key === eye) ?? arena.zones.find((s) => s.key === eye)
    let seed = 731
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const tones = [
      '#69465e',
      '#604f70',
      '#393554',
      '#35293d',
      '#3a2440',
      '#756688',
      '#9a7290',
      '#201f32',
    ]
    const add = (x: number, y: number, z: number, list: Figure[]) => {
      const height = 0.89 + rand() * 0.2
      const angle = Math.atan2(-x, -13 - z) + (rand() - 0.5) * 0.55
      const color = tones[Math.floor(rand() * tones.length)]
      const phone = rand() < 0.28
      if (at && Math.hypot(x - at.x, z - at.z) < 1.35) return
      list.push({ x, y, z, height, angle, color })
      if (phone) points.push(x + 0.24, y + height * 0.94, z)
    }
    for (const s of arena.seats) add(s.x, s.y, s.z, seated)
    for (const z of arena.zones) {
      for (let x = 0.37; x < z.width - 0.14; x += 0.58)
        for (let d = 0.39; d < z.depth - 0.13; d += 0.62)
          add(
            z.x - z.width / 2 + x + rand() * 0.13,
            0.69,
            z.z - z.depth / 2 + d + rand() * 0.2,
            standing,
          )
    }
    const lights = new BufferGeometry()
    lights.setAttribute('position', new Float32BufferAttribute(points, 3))
    return { seated, standing, lights }
  }, [arena, eye])
  useEffect(() => () => lights.dispose(), [lights])
  return (
    <>
      <Fans people={seated} />
      <Fans people={standing} standing />
      <points geometry={lights}>
        <pointsMaterial size={0.091} color="#fff3e5" sizeAttenuation />
      </points>
    </>
  )
}
