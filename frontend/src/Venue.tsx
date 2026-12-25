import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Color, DoubleSide, InstancedMesh, Object3D, Vector3 } from 'three'
import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react'
import type { Arena } from './model'
import { Audience } from './arena/Audience'
import { Camera } from './arena/Camera'
import { chair, decks, distantChair, plates } from './arena/geometry'
import { floorLabel, seatNumbers } from './arena/textures'
import { Scenery, useTexture } from './arena/Scenery'
import { audiencePosition, shade, tiersFor, type Block } from './arena/view'

export type CameraAction = 'reset' | 'in' | 'out'
export type CameraRef = RefObject<((action: CameraAction) => void) | null>
type Props = {
  arena: Arena
  control: CameraRef
  image: string
  eye?: string
  selected: string[]
  pick: (key: string) => void
  hover: (key: string) => void
  blocks: Block[]
  focus: (block: Block) => void
  active?: Block
  failure: () => void
}

function Numbers({ block }: { block: Block }) {
  const atlas = useTexture(
    () => seatNumbers(block.seats.map((s) => s.row_label + s.seat_number)),
    String(block.id),
  )
  const geometry = useMemo(() => plates(block.seats), [block])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial map={atlas} transparent depthWrite={false} />
    </mesh>
  )
}

function Seats({ block, selected, pick, hover, eye, active }: Props & { block: Block }) {
  const focused = block === active && !eye
  const seats = block.seats
  const shape = useMemo(() => (focused ? chair() : distantChair()), [focused])
  const mesh = useRef<InstancedMesh>(null!)
  useEffect(() => () => shape.dispose(), [shape])
  useLayoutEffect(() => {
    const seat = new Object3D()
    seats.forEach((s, i) => {
      seat.position.set(s.x, s.y, s.z)
      seat.rotation.y = s.yaw
      seat.updateMatrix()
      mesh.current.setMatrixAt(i, seat.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [seats, shape])
  useLayoutEffect(() => {
    seats.forEach((s, i) => {
      const color = eye
        ? '#443653'
        : focused || selected.includes(s.key) || !s.available
          ? shade(s, selected)
          : block.color
      mesh.current.setColorAt(i, new Color(color))
    })
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true
  }, [seats, selected, eye, focused, block.color])
  return (
    <instancedMesh
      ref={mesh}
      args={[shape, undefined, seats.length]}
      onPointerMove={
        !focused
          ? undefined
          : (e) => {
              e.stopPropagation()
              hover(seats[e.instanceId!].key)
            }
      }
      onPointerOut={!focused ? undefined : () => hover('')}
      onClick={
        !focused
          ? undefined
          : (e) => {
              e.stopPropagation()
              if (e.delta < 5) pick(seats[e.instanceId!].key)
            }
      }
    >
      <meshStandardMaterial
        color={active && !focused && !eye ? '#585568' : '#ffffff'}
        roughness={0.76}
      />
    </instancedMesh>
  )
}

// A continuous picking surface lets visitors tap between chairs in overview.
function Sector({ block, focus, hover }: Pick<Props, 'focus' | 'hover'> & { block: Block }) {
  const radii = block.seats.map((s) => Math.hypot(s.x, s.z))
  const angles = block.seats.map((s) => Math.atan2(s.x, s.z))
  const first = Math.min(...angles),
    last = Math.max(...angles)
  return (
    <mesh
      rotation-x={-Math.PI / 2}
      position-y={block.seats[0].y + 1}
      onPointerOver={(e) => {
        e.stopPropagation()
        hover('b' + block.id)
      }}
      onPointerOut={() => hover('')}
      onClick={(e) => {
        e.stopPropagation()
        if (e.delta < 5) focus(block)
      }}
    >
      <ringGeometry
        args={[
          Math.min(...radii) - 0.55,
          Math.max(...radii) + 0.55,
          32,
          1,
          first - Math.PI / 2 - 0.032,
          last - first + 0.064,
        ]}
      />
      <meshBasicMaterial visible={false} side={DoubleSide} />
    </mesh>
  )
}

function Zone({ block, selected, focus, active, pick, hover }: Props & { block: Block }) {
  const z = block.zone!
  const texture = useTexture(() => floorLabel(block.tier), block.tier)
  return (
    <mesh
      position={[z.x, 0.02, z.z]}
      rotation-x={-Math.PI / 2}
      onClick={(e) => {
        e.stopPropagation()
        if (e.delta < 5) block === active ? pick(z.key) : focus(block)
      }}
      onPointerOver={() => hover(z.key)}
      onPointerOut={() => hover('')}
    >
      <planeGeometry args={[z.width, z.depth - 0.2]} />
      <meshBasicMaterial
        map={texture}
        transparent
        color={selected.includes(z.key) || !z.available ? shade(z, selected) : block.color}
      />
    </mesh>
  )
}

function Anchors({
  nodes,
  blocks,
}: {
  nodes: RefObject<Map<number, HTMLButtonElement>>
  blocks: Block[]
}) {
  const point = useMemo(() => new Vector3(), [])
  useFrame(({ camera, size }) => {
    // Projection runs before Three renders. On a delayed GLB load this can be
    // the only frame after the camera moves from its default position.
    camera.updateMatrixWorld()
    for (const b of blocks) {
      const node = nodes.current.get(b.id)
      if (!node) continue
      const s = b.anchor
      point.set(s.x, 'y' in s ? s.y + 1 : 0, s.z).project(camera)
      node.style.transform =
        'translate(-50%,-50%) translate(' +
        ((point.x + 1) * size.width) / 2 +
        'px,' +
        ((1 - point.y) * size.height) / 2 +
        'px)'
      node.hidden = point.z > 1 || Math.abs(point.x) > 0.91 || Math.abs(point.y) > 0.9
    }
  })
  return null
}

// R3F deliberately loses the context when a canvas unmounts. Unsubscribe on
// the manual 2D switch so only unexpected loss activates the fallback.
function ContextGuard({ failure }: Pick<Props, 'failure'>) {
  const canvas = useThree((state) => state.gl.domElement)
  useEffect(() => {
    canvas.addEventListener('webglcontextlost', failure)
    return () => canvas.removeEventListener('webglcontextlost', failure)
  }, [canvas, failure])
  return null
}

export function Venue(props: Props) {
  const { blocks, active, eye, arena, focus } = props
  const nodes = useRef(new Map<number, HTMLButtonElement>())
  const tiers = useMemo(() => tiersFor(blocks).filter((t) => !t.representative.zone), [blocks])
  const anchors = tiers.map((t, i) =>
    t.blocks.length === 6 ? t.blocks[[2, 1, 4, 2][i] ?? 2] : t.representative,
  )
  const steps = useMemo(() => decks(blocks), [blocks])
  useEffect(() => () => steps.dispose(), [steps])
  const overview = !eye && !active
  return (
    <>
      <Canvas camera={{ near: 0.05, far: 500 }} frameloop="demand" dpr={[1, 1.5]}>
        <ContextGuard failure={props.failure} />
        <Camera
          control={props.control}
          block={active}
          eye={eye ? audiencePosition(arena, [eye]) : undefined}
        />
        <Scenery image={props.image} inside={!!eye} />
        {active && !active.zone && !eye && <Numbers block={active} />}
        {eye && <Audience arena={arena} eye={eye} />}
        <mesh geometry={steps}>
          <meshBasicMaterial vertexColors side={DoubleSide} />
        </mesh>
        {blocks
          .filter((b) => !b.zone)
          .map((b) => (
            <Seats key={b.id} block={b} {...props} />
          ))}
        {!eye &&
          blocks.map((b) =>
            b.zone ? (
              <Zone key={b.id} block={b} {...props} />
            ) : overview ? (
              <Sector key={b.id} block={b} {...props} />
            ) : null,
          )}
        {overview && <Anchors nodes={nodes} blocks={anchors} />}
      </Canvas>
      {overview &&
        anchors.map((b) => (
          <button
            key={b.id}
            className="pin"
            ref={(el) => {
              if (el) nodes.current.set(b.id, el)
              else nodes.current.delete(b.id)
            }}
            onClick={() => focus(b)}
          >
            <i style={{ background: b.color }} />
            {b.tier}
          </button>
        ))}
    </>
  )
}
