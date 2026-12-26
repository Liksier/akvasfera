// Start conservatively on high-density screens. The pixel budget applies to
// WebGL only. The DOM, including text and hotspots, stays at native resolution.
const phone = [0.85, 1, 1.25, 1.5]
const desktop = [0.8, 1, 1.5, 2]
const pixels = [560000, 960000, 1760000, 2400000]

export function renderScale(width, height, nativeDpr, touch, tier) {
  const limit = Math.sqrt(pixels[tier] / Math.max(1, width * height))
  const cap = (touch ? phone : desktop)[tier]
  return Math.min(nativeDpr, cap, Math.max(0.42, Math.floor(limit * 100) / 100))
}

// Count only consecutive active frames, never the intentional idle delay.
// Recovery takes longer than a reduction to avoid resizing back and forth.
export function qualityMeter(initial) {
  let tier = initial,
    count = 0,
    elapsed = 0,
    good = 0
  return (ms) => {
    if (ms > 0 && ms < 500) {
      count++
      elapsed += Math.min(80, ms)
      if (elapsed < 1000) return tier
      const mean = elapsed / count
      good = mean < 18.5 ? good + 1 : 0
      if (mean > 24 && tier > 0) tier--
      if (good >= 5 && tier < 3) {
        tier++
        good = 0
      }
    } else good = 0
    count = elapsed = 0
    return tier
  }
}

export function followScroll(current, target, seconds, touch) {
  const diff = target - current
  if (!touch || Math.abs(diff) < 0.00007) return target
  // Native touch scrolling can deliver large, irregular steps on iOS.
  return target - diff * Math.exp(-16 * seconds)
}
