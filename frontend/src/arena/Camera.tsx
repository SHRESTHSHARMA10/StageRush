import { useThree } from '@react-three/fiber'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { useLayoutEffect, useRef } from 'react'
import type { CameraRef } from '../Venue'
import { framing, type Block, type audiencePosition } from './view'

export function Camera({
  control,
  eye,
  block,
}: {
  control: CameraRef
  block?: Block
  eye?: ReturnType<typeof audiencePosition>
}) {
  const { camera, gl, invalidate, size } = useThree()
  const { x, y, z } = eye ?? {}
  const previous = useRef<Vector3 | null>(null)
  const pose = framing(block, size.width / size.height)
  const [tx, ty, tz] = pose.target
  const [ox, oy, oz] = pose.offset
  const distance = pose.distance
  useLayoutEffect(() => {
    const lens = camera as PerspectiveCamera
    const canvas = gl.domElement
    function zoom(fov: number) {
      lens.fov = fov
      lens.updateProjectionMatrix()
      invalidate()
    }
    if (x !== undefined && y !== undefined && z !== undefined) {
      previous.current = null
      let yaw = 0,
        pitch = 0
      const look = () => {
        lens.rotation.set(pitch, yaw, 0, 'YXZ')
        invalidate()
      }
      const reset = () => {
        lens.position.set(x, y, z)
        yaw = Math.atan2(x, z + 13)
        pitch = Math.atan2(6.3 - y, Math.hypot(x, z + 13))
        zoom(size.width < size.height ? 85 : 70)
        look()
      }
      reset()
      let last: { x: number; y: number; id: number } | undefined
      const down = (e: PointerEvent) => {
        if (!e.isPrimary) return
        canvas.setPointerCapture(e.pointerId)
        last = { x: e.clientX, y: e.clientY, id: e.pointerId }
      }
      const move = (e: PointerEvent) => {
        if (last?.id !== e.pointerId) return
        const scale = (lens.fov * 0.034) / size.height
        yaw += (e.clientX - last.x) * scale
        pitch = MathUtils.clamp(pitch + (e.clientY - last.y) * scale, -1.45, 1.45)
        last.x = e.clientX
        last.y = e.clientY
        look()
      }
      const up = () => {
        last = undefined
      }
      const wheel = (e: WheelEvent) => {
        e.preventDefault()
        zoom(MathUtils.clamp(lens.fov + e.deltaY * 0.06, 28, 100))
      }
      canvas.style.touchAction = 'none'
      canvas.addEventListener('pointerdown', down)
      canvas.addEventListener('pointermove', move)
      canvas.addEventListener('lostpointercapture', up)
      canvas.addEventListener('wheel', wheel, { passive: false })
      control.current = (action) =>
        action === 'reset'
          ? reset()
          : zoom(MathUtils.clamp(lens.fov + (action === 'in' ? -10 : 10), 28, 100))
      return () => {
        canvas.removeEventListener('pointerdown', down)
        canvas.removeEventListener('pointermove', move)
        canvas.removeEventListener('lostpointercapture', up)
        canvas.removeEventListener('wheel', wheel)
        control.current = null
      }
    }
    zoom(44)
    const orbit = new OrbitControls(lens, canvas)
    const target = new Vector3(tx, ty, tz)
    const destination = new Vector3(ox, oy, oz).normalize().multiplyScalar(distance).add(target)
    const from = lens.position.clone()
    const start = previous.current
    previous.current = orbit.target
    orbit.minDistance = 4
    orbit.maxDistance = Math.max(185, distance * 1.3)
    orbit.maxPolarAngle = 1.04
    orbit.screenSpacePanning = false
    orbit.maxTargetRadius = 42
    orbit.cursor.set(0, 5, 0)
    let animation = 0
    const stop = () => cancelAnimationFrame(animation)
    const reset = () => {
      stop()
      lens.position.copy(destination)
      orbit.target.copy(target)
      orbit.update()
      invalidate()
    }
    if (start && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const begin = performance.now()
      const arc = Math.min(18, from.distanceTo(destination) * 0.18)
      const fly = (now: number) => {
        const progress = MathUtils.smoothstep(now - begin, 0, 720)
        lens.position.lerpVectors(from, destination, progress)
        lens.position.y += arc * Math.sin(progress * Math.PI)
        orbit.target.lerpVectors(start, target, progress)
        orbit.update()
        invalidate()
        if (progress < 1) animation = requestAnimationFrame(fly)
      }
      animation = requestAnimationFrame(fly)
    } else reset()
    control.current = (action) => {
      stop()
      if (action === 'reset') return reset()
      lens.position
        .sub(orbit.target)
        .multiplyScalar(action === 'in' ? 0.8 : 1.25)
        .add(orbit.target)
      orbit.update()
    }
    orbit.addEventListener('start', stop)
    orbit.addEventListener('change', invalidateOnChange)
    function invalidateOnChange() {
      invalidate()
    }
    return () => {
      stop()
      control.current = null
      orbit.dispose()
    }
  }, [
    camera,
    gl,
    invalidate,
    control,
    size.width,
    size.height,
    x,
    y,
    z,
    tx,
    ty,
    tz,
    ox,
    oy,
    oz,
    distance,
  ])
  return null
}
