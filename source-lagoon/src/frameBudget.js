// The ride owns the first half of the path. The remaining half maps to
// the whole scroll range, so swiping back cannot drag the camera into the tube.
export const panorama = 0.5
export const tubeEnd = 0.35
const descent = 12
const reveal = 4
export const duration = descent + reveal
const ramp = 1.5
const brake = 1.9
const exitSpeed = 0.34
const cruise = descent - ramp / 2 - ((1 - exitSpeed) * brake) / 2

export const fromScroll = (value) => panorama + (1 - panorama) * value
export const toScroll = (p) => Math.min(1, Math.max(0, (p - panorama) / (1 - panorama)))

// Integral of smoothstep. Both ends of a speed ramp have zero acceleration.
const rampDistance = (u) => u * u * u * (1 - u / 2)
export function ridePosition(t) {
  if (t <= 0) return 0
  if (t >= duration) return panorama
  if (t >= descent) {
    const u = (t - descent) / reveal
    // Ease into the aerial view and come to rest on the second chapter.
    return tubeEnd + (panorama - tubeEnd) * (u + u * u * (1 - u))
  }
  let distance = t - ramp / 2
  if (t < ramp) distance = ramp * rampDistance(t / ramp)
  if (t > descent - brake)
    distance -= (1 - exitSpeed) * brake * rampDistance((t - descent + brake) / brake)
  return (tubeEnd * distance) / cruise
}

// Use the full elapsed interval even when a slow GPU misses frames.
export function rideStep(t, delta) {
  return Math.min(duration, t + Math.max(0, delta))
}

export function followScroll(current, target, seconds, touch) {
  const diff = target - current
  if (!touch || Math.abs(diff) < 0.00007) return target
  return target - diff * Math.exp(-16 * seconds)
}
