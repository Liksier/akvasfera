import { useMemo, useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Vector3, MathUtils } from 'three'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { curve, tube, trackLength, startAt } from './route'
import { frameInspection, useInspectionInput } from './inspection'
import { fromScroll, toScroll, tubeEnd, ridePosition } from './frameBudget'

gsap.registerPlugin(ScrollTrigger)
gsap.ticker.lagSmoothing(0)
const { lerp, damp } = MathUtils
// Keep the same argument order as GLSL smoothstep.
const smoothstep = (start, end, x) => MathUtils.smoothstep(x, start, end)

// Lenis and ScrollTrigger share one clock, including chapter jumps.
export function useFlight(world, onProgress, change) {
  const lenis = useRef()
  useEffect(() => {
    const scroll = new Lenis({ lerp: 0.095, wheelMultiplier: 0.85, anchors: false })
    lenis.current = scroll
    world.scroll = scroll
    scroll.scrollTo(0, { immediate: true, force: true })
    scroll.stop()
    const sync = (trigger) => {
      if (world.ride !== 'tour') return
      // Rotating a phone changes scroll height even while Lenis is stopped.
      world.target = world.view ? world.returnProgress : fromScroll(trigger.progress)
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
    const tick = (seconds) => {
      if (world.ride === 'tour' && !world.view) scroll.raf(seconds * 1000)
      world.paint?.(seconds, onProgress, change)
    }
    const interrupt = () => {
      if (document.hidden && world.ride === 'playing') change('paused')
    }
    document.addEventListener('visibilitychange', interrupt)
    gsap.ticker.add(tick)
    return () => {
      document.removeEventListener('visibilitychange', interrupt)
      trigger.kill()
      gsap.ticker.remove(tick)
      scroll.destroy()
    }
  }, [world, onProgress, change])
  return (p) => {
    if (p === 0) return change('ready')
    const skip = world.ride !== 'tour'
    if (skip) {
      change('tour')
      world.target = p
    }
    lenis.current.scrollTo(toScroll(p) * lenis.current.limit, {
      immediate: skip,
      duration: 0.65 + Math.abs(world.progress - p) * 1.5,
      easing: (t) => t * t * (3 - 2 * t),
    })
  }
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
const times = [tubeEnd, 0.4, 0.45, 0.5, 0.535, 0.585, 0.63, 0.68, 0.745, 0.79, 0.85, 0.915, 1]

export default function CameraRig({ world, visit }) {
  useInspectionInput(world, visit)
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
    }),
    [world],
  )
  useFrame(({ camera, size }, delta) => {
    const p = world.progress,
      t = world.rideTime
    const { look, eye, direction, temp } = state
    const dt = Math.min(0.45, delta)
    const mobile = 1 - smoothstep(0.48, 1.25, size.width / size.height)
    const speed =
      world.ride === 'playing'
        ? ((p - ridePosition(t - 1 / 60)) * (trackLength - startAt) * 60) / tubeEnd
        : 0
    if (world.ride !== 'paused')
      state.velocity = damp(state.velocity, Math.min(1, speed / 30), 5, dt)
    world.night = damp(world.night, world.mode / 2, 3.2, dt)
    world.distance = lerp(startAt, trackLength, Math.min(1, p / 0.35))
    if (p <= 0.35) {
      const u = world.distance / trackLength
      tube.getPointAt(u, eye)
      // Look a short distance ahead to soften the camera turn at each bend.
      tube.getPointAt(Math.min(1, u + 2.8 / trackLength), temp)
      if (u < 0.9999) direction.subVectors(temp, eye).normalize()
      else tube.getTangentAt(u, direction)
      world.tangent.copy(direction)
      const tilt = (1 - smoothstep(0, 0.046, p)) * (1 - mobile * 1.29)
      direction.applyAxisAngle(temp.set(0, 1, 0), 0.284 * tilt)
      direction.y += 0.008 * tilt + 0.008 * Math.sin(t * 0.43)
      direction.lerp(temp.copy(focus.points[0]).sub(eye).normalize(), smoothstep(0.336, tubeEnd, p))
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
    const baseFov =
      lerp(76, 73 + mobile * 3, smoothstep(0.3, 0.46, p)) -
      10 * smoothstep(0.85, 1, p) +
      state.velocity * 9 * (1 - smoothstep(0.31, 0.4, p))
    const fov = frameInspection(world, state, dt, mobile, baseFov)
    if (Math.abs(fov - camera.fov) > 0.001) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    camera.position.copy(eye)
    camera.lookAt(look)
    camera.rotateZ(0.009 * Math.sin(t * 0.61) * (1 - smoothstep(0.3, 0.36, p)))
    world.speed = speed * 3.6
    world.height = eye.y
  }, -2)
  return null
}
