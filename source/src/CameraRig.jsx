import { useMemo, useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Vector3, MathUtils } from 'three'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { curve, tube, trackLength, startAt, zones } from './route'

gsap.registerPlugin(ScrollTrigger)
gsap.ticker.lagSmoothing(0)
const { lerp, damp } = MathUtils
// Keep the same argument order as GLSL smoothstep.
const smoothstep = (start, end, x) => MathUtils.smoothstep(x, start, end)

// Lenis and ScrollTrigger share one clock, including chapter jumps.
export function useFlight(world, onProgress) {
  const lenis = useRef()
  useEffect(() => {
    const scroll = new Lenis({ lerp: 0.095, wheelMultiplier: 0.85, anchors: false })
    lenis.current = scroll
    const sync = ({ progress }) => {
      world.progress = progress
      onProgress(progress)
    }
    const trigger = ScrollTrigger.create({
      trigger: '#route',
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: sync,
      onRefresh: sync,
    })
    sync(trigger)
    scroll.on('scroll', ScrollTrigger.update)
    const tick = (seconds) => scroll.raf(seconds * 1000)
    gsap.ticker.add(tick)
    return () => {
      trigger.kill()
      gsap.ticker.remove(tick)
      scroll.destroy()
    }
  }, [world, onProgress])
  return (p) =>
    lenis.current.scrollTo(p * lenis.current.limit, {
      duration: 0.65 + Math.abs(world.progress - p) * 1.5,
      easing: (t) => t * t * (3 - 2 * t),
    })
}

const orbit = curve([
  [-13, 20, 43],
  [-7, 19, 37],
  [12, 23, 39],
  [34, 35, 41],
  [37, 42, 30],
  [18, 44, 46],
  [-10, 38, 47],
  [-22, 31, 41],
  [-5, 25, 42],
  [8, 23, 39],
  [16, 25, 40],
  [13, 39, 37],
  [0, 65, 17],
])
const focus = curve([
  [0, 14, 0],
  [0, 11, 0],
  [0, 8, 0],
  [0, 5, 0],
  [0, 4, 0],
  [0, 4, 0],
  [0, 4, 0],
  [0, 5, 0],
  [0, 5, 0],
  [0, 5, 0],
  [0, 5, 0],
  [0, 3, 0],
  [0, 0, 0],
])
const times = [0.35, 0.38, 0.43, 0.5, 0.535, 0.585, 0.63, 0.68, 0.745, 0.79, 0.85, 0.915, 1]

export default function CameraRig({ world }) {
  const state = useMemo(
    () => ({
      look: new Vector3(),
      eye: new Vector3(),
      temp: new Vector3(),
      direction: new Vector3(),
      focusEye: new Vector3(),
      focusTarget: new Vector3(),
      blend: 0,
      velocity: 0,
      prev: world.progress,
    }),
    [world],
  )
  useFrame(({ camera, clock, size }, delta) => {
    const p = world.progress,
      t = clock.elapsedTime
    const { look, eye, direction, temp } = state
    const dt = Math.min(0.45, delta)
    const mobile = 1 - smoothstep(0.48, 1.25, size.width / size.height)
    const speed = Math.min(1, (Math.abs(p - state.prev) / Math.max(0.001, delta)) * 6)
    state.prev = p
    state.velocity = damp(state.velocity, speed, 5, dt)
    world.night = damp(world.night, world.mode / 2, 3.2, dt)
    world.distance = lerp(startAt, trackLength, Math.min(1, p / 0.35))
    if (p <= 0.35) {
      const u = world.distance / trackLength
      tube.getPointAt(u, eye)
      tube.getTangentAt(u, direction)
      world.tangent.copy(direction)
      const tilt = (1 - smoothstep(0, 0.046, p)) * (1 - mobile * 1.29)
      direction.applyAxisAngle(temp.set(0, 1, 0), 0.284 * tilt)
      direction.y += 0.008 * tilt + 0.008 * Math.sin(t * 0.43)
      eye.y -= 0.22 * (1 - smoothstep(0.31, 0.35, p))
      look.copy(eye).addScaledVector(direction, 10)
    } else {
      const n = times.findIndex((value) => value >= p)
      const u = (n - 1 + (p - times[n - 1]) / (times[n] - times[n - 1])) / (times.length - 1)
      orbit.getPoint(u, eye)
      focus.getPoint(u, look)
      eye.addScaledVector(temp.subVectors(eye, look), mobile * 0.99 * smoothstep(0.35, 0.49, p))
      const offset = smoothstep(0.85, 1, p) * 18 * (1 - mobile)
      look.x -= offset
      eye.x -= offset
    }
    const bob = 1 - smoothstep(0.25, 0.35, p)
    eye.y += Math.sin(0.83 * t) * 0.052 * bob
    eye.x += Math.sin(0.52 * t) * 0.054 * bob
    if (world.selected !== null) {
      const zone = zones[world.selected]
      state.focusEye.fromArray(zone.eye)
      state.focusTarget.fromArray(zone.target)
      state.focusTarget.x -= 5.5 * (1 - mobile)
      state.focusTarget.y -= 5 * mobile
    }
    state.blend = damp(state.blend, world.selected === null ? 0 : 1, 4.4, dt)
    eye.lerp(state.focusEye, state.blend)
    look.lerp(state.focusTarget, state.blend)
    camera.position.copy(eye)
    camera.lookAt(look)
    camera.rotateZ(0.009 * Math.sin(t * 0.61) * (1 - smoothstep(0.3, 0.36, p)))
    camera.fov =
      lerp(76, 73 + mobile * 3, smoothstep(0.3, 0.46, p)) -
      10 * smoothstep(0.85, 1, p) +
      state.velocity * 9 * (1 - smoothstep(0.31, 0.4, p))
    camera.updateProjectionMatrix()
    world.speed = lerp(72, 96, smoothstep(0, 0.23, p)) + state.velocity * 46
    world.height = eye.y
  }, -2)
  return null
}
