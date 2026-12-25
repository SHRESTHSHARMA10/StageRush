import { useLoader } from '@react-three/fiber'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {
  AdditiveBlending,
  DoubleSide,
  SRGBColorSpace,
  TextureLoader,
  RepeatWrapping,
  Texture,
} from 'three'
import { memo, useEffect, useMemo } from 'react'
import { halo, spotlight } from './textures'
import { phones, rafters, terraces } from './geometry'
import fans from './crowd.webp'
import stageUrl from './concert-stage-light.glb?url'

export function useTexture(create: () => Texture, key = '') {
  const texture = useMemo(create, [key])
  useEffect(() => () => texture.dispose(), [texture])
  return texture
}

// GLTFLoader normally fetches embedded blob URLs with ImageBitmapLoader.
// Production CSP permits blob images only through img-src, so use HTMLImageElement.
const stageLoader = new GLTFLoader().register((parser) => {
  parser.textureLoader = new TextureLoader(parser.options.manager)
  return { name: 'StageRushEmbeddedImages' }
})

function Stage({ image }: { image: string }) {
  const { scene } = useLoader(stageLoader, stageUrl)
  const photo = useLoader(TextureLoader, image)
  photo.colorSpace = SRGBColorSpace
  const beam = useTexture(spotlight)
  const glow = useTexture(halo)
  return (
    <>
      <primitive object={scene} scale={[2, 1.85, 1.28]} position={[0, 0, -10]} />
      {[0.3, 1.73].map((y) => (
        <mesh key={y} position={[0, y, -7.02]}>
          <planeGeometry args={[11.93, 0.045]} />
          <meshBasicMaterial color="#ff98a2" />
        </mesh>
      ))}
      {[-1, 0, 1].map((side) => (
        <group
          key={side}
          position={[side * 8.45, side ? 6.1 : 4.62, side ? -10 : -10.65]}
          rotation-y={-side * 0.49}
        >
          <mesh scale={side ? [3.85, 2.3, 1] : [10.4, 5.12, 1]}>
            <planeGeometry />
            <meshBasicMaterial map={photo} toneMapped={false} />
          </mesh>
          <mesh position-z={-0.045} scale={side ? [3.96, 2.42, 1] : [10.55, 5.26, 1]}>
            <planeGeometry />
            <meshBasicMaterial color="#ff978c" />
          </mesh>
        </group>
      ))}
      {Array.from({ length: 13 }, (_, i) => {
        const tint = ['#58ecff', '#ff4592', '#aa76ff', '#ffcd82'][i % 4]
        return (
          <group key={i} position={[(i - 6) * 0.88, 7.72, -7.45]} rotation={[0.39, 0, (6 - i) * 0.105]}>
            <mesh position-y={6.5}>
              <planeGeometry args={[3.2, 13]} />
              <meshBasicMaterial
                map={beam}
                color={tint}
                transparent
                opacity={0.55}
                blending={AdditiveBlending}
                depthWrite={false}
                side={DoubleSide}
              />
            </mesh>
            <sprite scale={[1.25, 1.25, 1]}>
              <spriteMaterial map={glow} color={tint} blending={AdditiveBlending} depthWrite={false} />
            </sprite>
          </group>
        )
      })}
    </>
  )
}

export const Scenery = memo(function Scenery({ image, inside }: { image: string; inside: boolean }) {
  const { structure, people } = useMemo(terraces, [])
  const lights = useMemo(phones, [])
  const truss = useMemo(rafters, [])
  const spectators = useLoader(TextureLoader, fans)
  spectators.colorSpace = SRGBColorSpace
  spectators.wrapS = RepeatWrapping
  return (
    <>
      <color attach="background" args={['#0c0918']} />
      <fog attach="fog" args={['#211738', inside ? 14 : 34, inside ? 57 : 86]} />
      <hemisphereLight args={['#ffe7ff', '#7367a4', inside ? 0.84 : 1.55]} />
      <directionalLight position={[4, 12, 9]} intensity={inside ? 0.7 : 1.45} />
      <pointLight color="#ff296a" position={[-4, 5, -6]} intensity={190} distance={17} />
      <pointLight color="#61caff" position={[5, 6, -6]} intensity={215} distance={18} />
      <Stage image={image} />
      <mesh rotation-x={-Math.PI / 2} position-y={-0.04}>
        <circleGeometry args={[20, 64]} />
        <meshStandardMaterial color="#262438" roughness={0.62} />
      </mesh>
      <points geometry={lights}>
        <pointsMaterial color="#fff9ed" size={0.085} transparent opacity={0.87} />
      </points>
      <mesh geometry={structure}>
        <meshBasicMaterial vertexColors side={DoubleSide} />
      </mesh>
      <mesh geometry={people}>
        <meshBasicMaterial map={spectators} vertexColors alphaTest={0.38} side={DoubleSide} />
      </mesh>
      {inside && (
        <mesh rotation-x={Math.PI / 2} position-y={18.1}>
          <circleGeometry args={[29, 64]} />
          <meshBasicMaterial color="#201a33" />
        </mesh>
      )}
      <lineSegments geometry={truss} visible={inside}>
        <lineBasicMaterial color="#64597f" />
      </lineSegments>
      {inside &&
        [0, 1, 2, 3].map((i) => (
          <group key={i} rotation-y={(i * Math.PI) / 2}>
            <mesh position={[0, 0.45, 6.1]}>
              <planeGeometry args={[12.2, 0.9]} />
              <meshStandardMaterial side={DoubleSide} color="#171522" />
            </mesh>
            <mesh position={[0, 0.9, 6.1]} rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.042, 0.042, 12.2, 8]} />
              <meshStandardMaterial color="#bfbad7" />
            </mesh>
          </group>
        ))}
      {inside &&
        Array.from({ length: 12 }, (_, i) => (
          <mesh
            key={i}
            position={[Math.sin(i * 36) * 0.26, 0.99, -5.23 + i * 0.95]}
            scale-x={i % 2 ? -1 : 1}
          >
            <planeGeometry args={[11.6, 2.05 + Math.sin(i * 34) * 0.17]} />
            <meshBasicMaterial
              map={spectators}
              alphaTest={0.4}
              side={DoubleSide}
              color={i % 2 ? '#fff1ea' : '#a6acff'}
            />
          </mesh>
        ))}
    </>
  )
})
