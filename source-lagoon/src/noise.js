import * as THREE from 'three'

export function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

// Tileable noise and two gradient channels for the water normals.
export function makeNoise() {
  const rand = random(403)
  const n = 512
  const field = new Float32Array(n * n)
  const smooth = (t) => t * t * (3 - 2 * t)
  for (let s = 8; s <= n; s *= 2) {
    const grid = Float32Array.from({ length: s * s }, rand)
    const get = (x, y) => grid[(y % s) * s + (x % s)]
    const weight = (8 / s) ** 0.75
    for (let i = 0; i < field.length; i++) {
      const x = ((i % n) * s) / n,
        y = (Math.floor(i / n) * s) / n
      const a = Math.floor(x),
        b = Math.floor(y)
      const u = smooth(x - a),
        v = smooth(y - b)
      field[i] +=
        weight *
        ((1 - v) * ((1 - u) * get(a, b) + u * get(a + 1, b)) +
          v * ((1 - u) * get(a, b + 1) + u * get(a + 1, b + 1)) -
          0.5)
    }
  }
  const pixels = new Uint8ClampedArray(n * n * 4)
  const at = (x, y) => field[((y + n) % n) * n + ((x + n) % n)]
  for (let i = 0; i < field.length; i++) {
    const x = i % n,
      y = Math.floor(i / n)
    pixels[4 * i] = 128 + field[i] * 140
    pixels[4 * i + 1] = 128 + (at(x + 1, y) - at(x - 1, y)) * 1620
    pixels[4 * i + 2] = 128 + (at(x, y + 1) - at(x, y - 1)) * 1620
    pixels[4 * i + 3] = rand() * 255
  }
  const tex = new THREE.DataTexture(new Uint8Array(pixels.buffer), n, n)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.minFilter = THREE.LinearMipMapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.generateMipmaps = tex.needsUpdate = true
  return tex
}
