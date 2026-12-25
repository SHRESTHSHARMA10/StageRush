import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { Color, InstancedMesh, Object3D } from 'three'
import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import type { Arena } from './model'

export type CameraAction = 'reset' | 'in' | 'out'
type CameraRef = RefObject<((action: CameraAction) => void) | null>
type Props = Arena & {
  control: CameraRef
  selected: string[]
  pick: (key: string) => void
  hover: (key: string) => void
}

function Camera({ control }: { control: CameraRef }) {
  const { camera, gl, invalidate, size } = useThree()
  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement)
    controls.minDistance = 7
    controls.maxDistance = 78
    controls.enablePan = false
    const reset = () => {
      camera.position
        .set(0, 34, 19)
        .multiplyScalar(Math.min(1.95, Math.max(1, (1.04 * size.height) / size.width)))
      controls.update()
      invalidate()
    }
    reset()
    control.current = (action) => {
      if (action === 'reset') return reset()
      camera.position.multiplyScalar(action === 'in' ? 0.8 : 1.25)
      controls.update()
    }
    controls.maxPolarAngle = Math.PI * 0.47
    controls.addEventListener('change', () => invalidate())
    controls.update()
    return () => {
      control.current = null
      controls.dispose()
    }
  }, [camera, gl, invalidate, control, size.width, size.height])
  return null
}

function Seats({ seats, selected, pick, hover }: Props) {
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
        new Color(selected.includes(s.key) ? '#d0ff51' : !s.available ? '#404152' : '#a498ff'),
      )
    })
    mesh.current.instanceMatrix.needsUpdate = true
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [seats, selected])
  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, seats.length]}
      onPointerMove={(e) => {
        e.stopPropagation()
        hover(seats[e.instanceId!].key)
      }}
      onPointerOut={() => hover('')}
      onClick={(e) => {
        e.stopPropagation()
        if (e.delta < 5) pick(seats[e.instanceId!].key)
      }}
    >
      <boxGeometry args={[0.72, 0.56, 0.74]} />
      <meshStandardMaterial />
    </instancedMesh>
  )
}

export function Venue(props: Props) {
  return (
    <Canvas camera={{ position: [0, 34, 19], fov: 43 }} frameloop="demand" dpr={[1, 2]}>
      <Camera control={props.control} />
      <ambientLight intensity={1.2} />
      <directionalLight position={[4, 16, 9]} intensity={2} />
      <mesh position={[0, -0.3, 0]}>
        <boxGeometry args={[24, 0.5, 25]} />
        <meshStandardMaterial color="#232237" />
      </mesh>
      <mesh position={[0, 0.6, -9]}>
        <boxGeometry args={[14, 1.2, 5]} />
        <meshStandardMaterial color="#49445e" />
      </mesh>
      {Array.from({ length: 29 }, (_, i) => {
        const h = 1 + Math.abs(Math.sin(i * 0.42)) * 2.8
        return (
          <mesh key={i} position={[(i - 14) * 0.44, 1.2 + h / 2, -11]}>
            <boxGeometry args={[0.28, h, 0.18]} />
            <meshBasicMaterial color="#ccfc53" />
          </mesh>
        )
      })}
      {props.zones.map((z) => (
        <mesh
          key={z.id}
          position={[z.x, 0, z.z]}
          onClick={(e) => {
            if (e.delta < 5) props.pick(z.key)
          }}
          onPointerOver={() => props.hover(z.key)}
          onPointerOut={() => props.hover('')}
        >
          <boxGeometry args={[z.width, 0.15, z.depth - 0.25]} />
          <meshStandardMaterial
            color={
              props.selected.includes(z.key)
                ? '#d0ff51'
                : !z.available
                  ? '#404152'
                  : z.z < 0
                    ? '#fa8971'
                    : '#47cebb'
            }
          />
        </mesh>
      ))}
      <Seats {...props} />
    </Canvas>
  )
}
