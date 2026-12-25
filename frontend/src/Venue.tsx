import { Canvas } from '@react-three/fiber'
import { Color, InstancedMesh, Object3D } from 'three'
import { useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import type { Arena } from './model'
import { Camera } from './arena/Camera'
import { chair } from './arena/geometry'
import { floorLabel } from './arena/textures'
import { Scenery, useTexture } from './arena/Scenery'
import { audiencePosition } from './arena/view'

export type CameraAction = 'reset' | 'in' | 'out'
export type CameraRef = RefObject<((action: CameraAction) => void) | null>
type Props = Arena & {
  control: CameraRef
  image: string
  inside: boolean
  selected: string[]
  pick: (key: string) => void
  hover: (key: string) => void
}

function Seats({ seats, selected, pick, hover, inside }: Props) {
  const shape = useMemo(chair, [])
  const mesh = useRef<InstancedMesh>(null!)
  useLayoutEffect(() => {
    const seat = new Object3D()
    seats.forEach((s, i) => {
      seat.position.set(s.x, s.y, s.z)
      seat.rotation.y = s.yaw
      seat.updateMatrix()
      mesh.current.setMatrixAt(i, seat.matrix)
      mesh.current.setColorAt(
        i,
        new Color(selected.includes(s.key) ? '#d0ff51' : !s.available ? '#39394e' : '#24cbbd'),
      )
    })
    mesh.current.instanceMatrix.needsUpdate = true
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [seats, selected])
  return (
    <instancedMesh
      ref={mesh}
      args={[shape, undefined, seats.length]}
      onPointerMove={
        inside
          ? undefined
          : (e) => {
              e.stopPropagation()
              hover(seats[e.instanceId!].key)
            }
      }
      onPointerOut={inside ? undefined : () => hover('')}
      onClick={
        inside
          ? undefined
          : (e) => {
              e.stopPropagation()
              if (e.delta < 5) pick(seats[e.instanceId!].key)
            }
      }
    >
      <meshStandardMaterial color={inside ? '#6e627a' : 'white'} />
    </instancedMesh>
  )
}

function Risers({ seats }: Arena) {
  const mesh = useRef<InstancedMesh>(null!)
  useLayoutEffect(() => {
    const step = new Object3D()
    seats.forEach((s, i) => {
      step.position.set(s.x, (s.y - 0.55) / 2 - 0.02, s.z)
      step.rotation.y = s.yaw
      step.scale.set(Math.abs(Math.sin(s.yaw)) > 0.9 ? 0.9 : 1, s.y - 0.48, 1)
      step.updateMatrix()
      mesh.current.setMatrixAt(i, step.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [seats])
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, seats.length]}>
      <boxGeometry />
      <meshStandardMaterial color="#39364b" />
    </instancedMesh>
  )
}
function Zone({
  zone: z,
  selected,
  hover,
  pick,
}: { zone: Arena['zones'][number] } & Pick<Props, 'selected' | 'hover' | 'pick'>) {
  const texture = useTexture(() => floorLabel(z.label), z.label)
  return (
    <mesh
      position={[z.x, 0.02, z.z]}
      rotation-x={-Math.PI / 2}
      onClick={(e) => {
        if (e.delta < 5) pick(z.key)
      }}
      onPointerOver={() => hover(z.key)}
      onPointerOut={() => hover('')}
    >
      <planeGeometry args={[z.width, z.depth - 0.2]} />
      <meshBasicMaterial
        map={texture}
        transparent
        color={
          selected.includes(z.key)
            ? '#d0ff51'
            : !z.available
              ? '#686678'
              : z.z < 0
                ? '#ff9373'
                : '#9d9aff'
        }
      />
    </mesh>
  )
}
export function Venue(props: Props) {
  return (
    <Canvas camera={{ near: 0.04, far: 140 }} frameloop="demand" dpr={[1, 1.5]}>
      <Camera
        control={props.control}
        eye={props.inside ? audiencePosition(props, props.selected) : undefined}
      />
      <Scenery image={props.image} inside={props.inside} />
      <Risers {...props} />
      {!props.inside && props.zones.map((z) => <Zone key={z.id} zone={z} {...props} />)}
      <Seats {...props} />
    </Canvas>
  )
}
