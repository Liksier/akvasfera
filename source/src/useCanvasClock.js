import { duration, followScroll, ridePosition, rideStep } from './frameBudget'

const touch = matchMedia('(pointer: coarse)').matches

// The GSAP clock drives both the camera and the HTML overlays. No synthetic
// scrolling, layout measurements or canvas resizes during the ride.
export function useCanvasClock(world) {
  function onCreated({ advance, get }) {
    let last,
      lastActive = 0,
      elapsed = 0
    let mode, view, yaw, pitch, zoom, size, motion
    world.paint = (now, updateUI, change) => {
      if (document.hidden) {
        last = undefined
        return
      }
      const { lens, ride } = world
      const nextSize = get().size
      const moving =
        ride === 'playing' ||
        motion !== ride ||
        (ride === 'tour' && world.target !== world.progress) ||
        mode !== world.mode ||
        view !== world.view ||
        lens.yaw !== yaw ||
        lens.pitch !== pitch ||
        lens.zoom !== zoom ||
        size !== nextSize
      if (moving) lastActive = now
      const dt = last == null || motion !== ride ? 1 / 60 : now - last
      if (dt < (now - lastActive < 1.35 ? 0.0105 : 0.032)) return
      last = now
      mode = world.mode
      view = world.view
      yaw = lens.yaw
      pitch = lens.pitch
      zoom = lens.zoom
      size = nextSize
      motion = ride
      const delta = Math.min(0.12, dt)
      let progress
      if (ride === 'tour') {
        const target = world.view ? world.returnProgress : world.target
        progress = followScroll(world.progress, target, delta, touch && !world.view && !world.snap)
        world.snap = false
      } else {
        if (ride === 'playing') world.rideTime = rideStep(world.rideTime, dt)
        progress = ridePosition(world.rideTime)
        if (ride === 'playing' && world.rideTime === duration) change('tour')
      }
      if (progress !== world.progress) {
        world.progress = progress
        updateUI(progress)
      }
      elapsed += delta
      advance(elapsed)
    }
  }

  return {
    dpr: [1, 2],
    onCreated,
    frameloop: 'never',
    gl: { antialias: true, alpha: false },
    resize: { scroll: false, debounce: { scroll: 0, resize: 90 } },
  }
}
