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
import { halo, spotlight, silhouettes, ledWall } from './textures'
import { phones, rafters, terraces } from './geometry'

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
  const wall = useTexture(ledWall)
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
          position={[side * 7.95, side ? 5.9 : 4.62, side ? -10 : -10.65]}
          rotation-y={-side * 0.49}
        >
          <mesh scale={side ? [3.4, 2.3, 1] : [10.4, 5.12, 1]}>
            <planeGeometry />
            <meshBasicMaterial map={side ? photo : wall} toneMapped={false} />
          </mesh>
          <mesh position-z={-0.045} scale={side ? [3.48, 2.4, 1] : [10.55, 5.26, 1]}>
            <planeGeometry />
            <meshBasicMaterial color="#ff978c" />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 6.18, 7.4, -7.1]}>
          {Array.from({ length: 6 }, (_, i) => (
            <mesh key={i} position={[0, -i * 0.55, i * i * 0.012]} rotation-x={i * 0.052}>
              <boxGeometry args={[0.83, 0.51, 0.65]} />
              <meshStandardMaterial color="#100f18" roughness={0.68} />
            </mesh>
          ))}
        </group>
      ))}
      {Array.from({ length: 13 }, (_, i) => {
        const tint = ['#58ecff', '#ff4592', '#aa76ff', '#ffcd82'][i % 4]
        return (
          <group key={i} position={[(i - 6) * 0.88, 7.72, -7.45]} rotation={[0.54, 0, (6 - i) * 0.112]}>
            <mesh position-y={6}>
              <planeGeometry args={[2.5, 12]} />
              <meshBasicMaterial
                map={beam}
                color={tint}
                transparent
                opacity={0.68}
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
  const spectators = useTexture(silhouettes)
  spectators.colorSpace = SRGBColorSpace
  spectators.wrapS = RepeatWrapping
  return (
    <>
      <color attach="background" args={['#0b0c14']} />
      <fog attach="fog" args={['#271b3a', inside ? 23 : 190, inside ? 98 : 330]} />
      <hemisphereLight args={['#ffe7ff', '#7367a4', inside ? 0.84 : 1.55]} />
      <directionalLight position={[4, 12, 9]} intensity={inside ? 0.7 : 1.45} />
      <pointLight color="#ff296a" position={[-7, 8, -6]} intensity={380} distance={36} />
      <pointLight color="#61caff" position={[7, 7, -6]} intensity={400} distance={36} />
      {inside && <directionalLight color="#ff7fb1" position={[0, 12, -25]} intensity={2.7} />}
      <group scale={[1.22, 1.26, 1.25]}>
        <Stage image={image} />
      </group>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.04}>
        <circleGeometry args={[37, 96]} />
        <meshStandardMaterial color="#1b1c2b" roughness={0.62} />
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
        <mesh rotation-x={Math.PI / 2} position-y={24.1}>
          <circleGeometry args={[52, 64]} />
          <meshBasicMaterial color="#201a33" />
        </mesh>
      )}
      <lineSegments geometry={truss} visible={inside}>
        <lineBasicMaterial color="#64597f" />
      </lineSegments>
      {inside &&
        [0, 1, 2, 3].map((i) => (
          <group key={i} rotation-y={(i * Math.PI) / 2}>
            <mesh position={[0, 0.45, 8.1]}>
              <planeGeometry args={[16.2, 0.9]} />
              <meshStandardMaterial side={DoubleSide} color="#171522" />
            </mesh>
            <mesh position={[0, 0.9, 8.1]} rotation-z={Math.PI / 2}>
              <cylinderGeometry args={[0.042, 0.042, 16.2, 8]} />
              <meshStandardMaterial color="#bfbad7" />
            </mesh>
          </group>
        ))}
    </>
  )
})
