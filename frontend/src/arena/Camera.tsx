import { useThree } from '@react-three/fiber'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { MathUtils, PerspectiveCamera } from 'three'
import { useLayoutEffect } from 'react'
import type { CameraRef } from '../Venue'
import type { audiencePosition } from './view'

export function Camera({
  control,
  eye,
}: {
  control: CameraRef
  eye?: ReturnType<typeof audiencePosition>
}) {
  const { camera, gl, invalidate, size } = useThree()
  const { x, y, z } = eye ?? {}
  useLayoutEffect(() => {
    const lens = camera as PerspectiveCamera
    const canvas = gl.domElement
    function zoom(fov: number) {
      lens.fov = fov
      lens.updateProjectionMatrix()
      invalidate()
    }
    if (x !== undefined && y !== undefined && z !== undefined) {
      let yaw = 0,
        pitch = 0
      const look = () => {
        lens.rotation.set(pitch, yaw, 0, 'YXZ')
        invalidate()
      }
      const reset = () => {
        lens.position.set(x, y, z)
        yaw = Math.atan2(x, z + 10)
        pitch = Math.atan2(4.6 - y, Math.hypot(x, z + 10))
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
    zoom(56)
    const orbit = new OrbitControls(lens, canvas)
    orbit.minDistance = 8
    orbit.maxDistance = 86
    orbit.maxPolarAngle = 0.83
    orbit.enablePan = true
    orbit.screenSpacePanning = false
    orbit.maxTargetRadius = 11
    orbit.cursor.set(0, 1.8, 0)
    const reset = () => {
      lens.position.set(0, 25, 23).multiplyScalar(Math.max(1, (1.08 * size.height) / size.width))
      orbit.target.set(0, 1.8, 0)
      orbit.update()
      invalidate()
    }
    reset()
    control.current = (action) => {
      if (action === 'reset') return reset()
      lens.position
        .sub(orbit.target)
        .multiplyScalar(action === 'in' ? 0.8 : 1.25)
        .add(orbit.target)
      orbit.update()
    }
    orbit.addEventListener('change', invalidateOnChange)
    function invalidateOnChange() {
      invalidate()
    }
    return () => {
      control.current = null
      orbit.dispose()
    }
  }, [camera, gl, invalidate, control, size.width, size.height, x, y, z])
  return null
}
