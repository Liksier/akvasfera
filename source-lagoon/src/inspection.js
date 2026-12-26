import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { Box3, MathUtils, Matrix4, Ray, Raycaster, Vector2, Vector3 } from 'three'
import { cabins, floors, localToWorld, poolViews, firstPlace } from './places'

const { clamp, damp, lerp } = MathUtils
export const neutral = () => ({ yaw: 0, pitch: 0, zoom: 1 })
const pickBounds = (center, size) =>
  new Box3().setFromCenterAndSize(new Vector3(...center), new Vector3(...size))
const localRay = new Ray()
const cabinBounds = pickBounds([0, 1.54, 0], [3.91, 3.08, 3.62])
const huts = cabins.map(({ x, z, angle }) =>
  new Matrix4().makeRotationY(angle).setPosition(x, 0, z).invert(),
)
const tower = pickBounds([-14, 10.4, -6], [7, 20.8, 7])
const pool = pickBounds([0, 0.2, 11], [15, 0.52, 18])
const raycaster = new Raycaster(),
  cursor = new Vector2(),
  hit = new Vector3()

// A few proxy volumes make direct taps on the roofs inexpensive. No need to
// raycast against the combined park mesh or hundreds of palm leaves.
function pick(event, world, camera, canvas, visit) {
  if (world.view?.place != null || world.stage < 1 || world.stage > 2) return
  const { width, height, left, top } = canvas.getBoundingClientRect()
  cursor.set((2 * (event.clientX - left)) / width - 1, 1 - (2 * (event.clientY - top)) / height)
  raycaster.setFromCamera(cursor, camera)
  const ray = raycaster.ray
  if (world.view == null || world.view.zone === 2) {
    let index = -1,
      dist = Infinity
    huts.forEach((toLocal, i) => {
      localRay.copy(ray).applyMatrix4(toLocal)
      if (!localRay.intersectBox(cabinBounds, hit)) return
      const length = localRay.origin.distanceToSquared(hit)
      if (length < dist) {
        dist = length
        index = i
      }
    })
    if (index >= 0) {
      visit(2, index)
      return
    }
  }
  if ((world.view == null || world.view.zone === 0) && ray.intersectsBox(tower)) {
    visit(0, world.view ? firstPlace[0] : null)
  } else if ((world.view == null || world.view.zone === 1) && ray.intersectsBox(pool)) {
    visit(1, world.view ? firstPlace[1] : null)
  }
}

export function zoomLens(world, multiplier) {
  world.lens.zoom = clamp(world.lens.zoom * multiplier, 0.8, 2.25)
}
export function useInspectionInput(world, visit) {
  const { camera, gl } = useThree()
  useEffect(() => {
    const el = gl.domElement,
      fingers = new Map()
    let origin, pinching
    const distance = () => {
      const [a, b] = fingers.values()
      return Math.hypot(a.x - b.x, a.y - b.y)
    }
    function down(e) {
      if (e.button !== 0) return
      const pos = { x: e.clientX, y: e.clientY }
      fingers.set(e.pointerId, pos)
      origin = fingers.size === 1 ? pos : null
      if (world.view) {
        el.setPointerCapture(e.pointerId)
        if (fingers.size === 2) pinching = distance()
      }
    }
    function move(e) {
      const prev = fingers.get(e.pointerId)
      if (!prev) return
      if (origin && Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > 6) origin = null
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (!world.view) return
      if (fingers.size === 2) {
        const d = distance()
        if (pinching > 0 && d > 0) zoomLens(world, d / pinching)
        pinching = d
      } else if (fingers.size === 1) {
        const k = 3.18 / Math.min(el.clientWidth, el.clientHeight) / world.lens.zoom
        const inside = world.view.place !== null
        world.lens.yaw += (e.clientX - prev.x) * k * (inside ? 1 : -1)
        world.lens.pitch = clamp(world.lens.pitch + (e.clientY - prev.y) * k, -1.45, 1.45)
      }
    }
    function up(e) {
      if (
        fingers.has(e.pointerId) &&
        origin &&
        e.type === 'pointerup' &&
        Math.hypot(e.clientX - origin.x, e.clientY - origin.y) < 7
      ) {
        pick(e, world, camera, el, visit)
      }
      fingers.delete(e.pointerId)
      origin = null
    }
    function wheel(e) {
      if (!world.view) return
      e.preventDefault()
      zoomLens(world, Math.exp(-e.deltaY * 0.0014))
    }
    function key(e) {
      if (!world.view) return
      switch (e.key) {
        case 'ArrowLeft':
          world.lens.yaw += 0.16
          break
        case 'ArrowRight':
          world.lens.yaw -= 0.16
          break
        case 'ArrowUp':
          world.lens.pitch = clamp(world.lens.pitch + 0.12, -1.45, 1.45)
          break
        case 'ArrowDown':
          world.lens.pitch = clamp(world.lens.pitch - 0.12, -1.45, 1.45)
          break
        case '+':
        case '=':
          zoomLens(world, 1.18)
          break
        case '-':
          zoomLens(world, 1 / 1.18)
          break
        default:
          return
      }
      e.preventDefault()
    }
    const listeners = {
      pointerdown: down,
      pointermove: move,
      pointerup: up,
      pointercancel: up,
      lostpointercapture: up,
      wheel,
    }
    for (const [name, fn] of Object.entries(listeners)) el.addEventListener(name, fn, { passive: false })
    window.addEventListener('keydown', key)
    return () => {
      for (const [name, fn] of Object.entries(listeners)) el.removeEventListener(name, fn)
      window.removeEventListener('keydown', key)
    }
  }, [camera, gl, world, visit])
}

const orbits = [
  { center: [-14, 10, -6], yaw: 0.6, pitch: 0.29, r: 23, min: 0.09 },
  { center: [0, 0.53, 11.45], yaw: 0.23, pitch: 0.52, r: 18.5, min: 0.194 },
  { center: [17.7, 1.36, -2.4], yaw: 0.094, pitch: 0.837, r: 17, min: 0.38 },
]

function interior(state, view, mobile) {
  const { focusEye: eye, focusTarget: target } = state
  const { zone, place: i, outside } = view
  let yaw, pitch, fov
  if (zone === 0) {
    const { y, angle } = floors[i]
    eye.fromArray(localToWorld(-14, -6, angle, 0, y + 1.57, outside ? 2.86 : 2.45))
    yaw = angle + (outside ? Math.PI : 0)
    pitch = outside ? -0.095 - y * 0.022 : -0.165
    fov = outside ? 74 + 12 * mobile : 76 + 31 * mobile
  } else if (zone === 2) {
    const { x, z, angle } = cabins[i]
    eye.fromArray(
      localToWorld(x, z, angle, outside ? -0.42 : 0, outside ? 1.565 : 1.697, outside ? -0.352 : 1.58),
    )
    yaw = angle + (outside ? Math.PI : 0)
    pitch = outside ? -0.18 : -0.273
    fov = outside ? 82 + 13 * mobile : 87 + 27 * mobile
  } else {
    const spot = poolViews[i]
    eye.fromArray(spot.eye)
    yaw = -spot.heading
    pitch = spot.tilt
    fov = 78 + 14 * mobile
  }
  yaw += state.yaw
  pitch = clamp(pitch + state.pitch, -1.36, 1.36)
  target
    .set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch))
    .add(eye)
  return fov
}

// Orbit in overview mode, then pan from a fixed eye point when inside.
// Teleport between rooms under a short fade to avoid flying through slabs.
export function frameInspection(world, state, dt, mobile, baseFov) {
  const { view, lens } = world
  const inside = view?.place != null
  if (view !== state.lastView) {
    Object.assign(state, neutral())
    if (inside || state.lastView?.place != null) state.blend = view ? 1 : 0
    state.lastView = view
  }
  let fov = baseFov
  if (view) {
    for (const k of ['yaw', 'pitch', 'zoom']) state[k] = damp(state[k], lens[k], 15, dt)
    if (inside) fov = interior(state, view, mobile)
    else {
      const o = orbits[view.zone],
        yaw = o.yaw + state.yaw
      const pitch = clamp(o.pitch + state.pitch, o.min, 1.432)
      lens.pitch =
        pitch === o.min ? Math.max(lens.pitch, o.min - o.pitch) : Math.min(lens.pitch, 1.432 - o.pitch)
      const r = o.r * (1 + mobile * [0.37, 0.53, 0.293][view.zone])
      state.focusTarget.fromArray(o.center)
      state.focusEye.setFromSphericalCoords(r, Math.PI / 2 - pitch, yaw).add(state.focusTarget)
      fov = 66 + mobile * 14
    }
    state.viewFov = clamp(fov / state.zoom, 30, 118)
  }
  state.blend = damp(state.blend, view ? 1 : 0, 5.4, dt)
  state.eye.lerp(state.focusEye, state.blend)
  state.look.lerp(state.focusTarget, state.blend)
  return lerp(baseFov, state.viewFov ?? baseFov, state.blend)
}
