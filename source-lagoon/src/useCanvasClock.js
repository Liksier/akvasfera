import { useState } from 'react'
import { followScroll, qualityMeter, renderScale } from './frameBudget'

const touch = matchMedia('(pointer: coarse)').matches
const small = navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4
const initial = small ? 1 : 2
const ratio = (width, height, tier) => renderScale(width, height, devicePixelRatio, touch, tier)

// Lenis, the DOM and the camera all advance on a single GSAP tick. Keep the
// water animated at rest, without burning a full frame for every screen refresh.
export function useCanvasClock(world) {
  const [dpr, setDpr] = useState(() => ratio(innerWidth, innerHeight, initial))

  function onCreated({ advance, get }) {
    const meter = qualityMeter(initial)
    let last,
      lastActive = 0,
      elapsed = 0,
      active = false
    let mode,
      view,
      yaw,
      pitch,
      zoom,
      size,
      tier = initial
    world.paint = (now, updateUI) => {
      if (document.hidden) return
      const target = world.view ? world.returnProgress : world.target
      const { lens } = world
      const nextSize = get().size
      const resized = size !== nextSize
      const moving =
        target !== world.progress ||
        mode !== world.mode ||
        view !== world.view ||
        lens.yaw !== yaw ||
        lens.pitch !== pitch ||
        lens.zoom !== zoom ||
        resized
      if (moving) lastActive = now
      const awake = now - lastActive < 1.35
      const dt = last == null ? 1 / 60 : now - last
      if (dt < (awake ? 0.0105 : 0.032)) return
      last = now
      mode = world.mode
      view = world.view
      yaw = lens.yaw
      pitch = lens.pitch
      zoom = lens.zoom
      const nextTier = meter(awake && active && !resized ? dt * 1000 : 0)
      active = awake
      if (resized || nextTier !== tier) {
        tier = nextTier
        size = nextSize
        setDpr(ratio(size.width, size.height, tier))
      }
      const delta = Math.min(0.12, dt)
      const progress = followScroll(world.progress, target, delta, touch && !world.view)
      if (progress !== world.progress) {
        world.progress = progress
        updateUI(progress)
      }
      elapsed += delta
      advance(elapsed)
    }
  }

  return {
    dpr,
    onCreated,
    frameloop: 'never',
    gl: { antialias: !touch && !small && devicePixelRatio <= 1, alpha: false },
    resize: { scroll: false, debounce: { scroll: 0, resize: 90 } },
  }
}
