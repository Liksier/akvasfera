import * as THREE from 'three'
import { TAU } from './parkGeometry.js'

// One bent trunk and a crown of pinnae, reused at different orientations and scales.
export function palmGeometry(distant = false) {
  const trunk = distant ? 3 : 7
  const fronds = distant ? 9 : 12
  const steps = distant ? 4 : 10
  const p = [],
    colors = [],
    indices = []
  const vertex = (x, y, z, color) => {
    p.push(x, y, z)
    colors.push(color.r, color.g, color.b)
  }
  for (let i = 0; i <= trunk; i++) {
    const t = i / trunk,
      r = 0.17 - 0.09 * t,
      x = t * t * 0.5
    for (let j = 0; j < 6; ++j) {
      const a = (TAU * j) / 6,
        k = 6 * i + j,
        next = 6 * i + ((j + 1) % 6)
      vertex(
        x + r * Math.sin(a),
        3.45 * t,
        r * Math.cos(a),
        new THREE.Color(i % 2 ? '#986b4b' : '#654c35'),
      )
      if (i < trunk) indices.push(k, next, k + 6, next, next + 6, k + 6)
    }
  }
  for (let l = 0; l < fronds; l++) {
    const a = l * 2.4,
      length = 2.05 - l * 0.06,
      lift = 0.64 + l * 0.16
    const leaf = new THREE.Color(['#09815d', '#47ae4b', '#1d994d', '#84be4e'][l % 4])
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        x = t * length,
        y = 3.4 + lift * t - 1.9 * t * t
      const w = 0.02 + Math.sin(Math.PI * t) ** 0.7 * (i % 2 ? 0.43 : 0.21)
      const k = p.length / 3
      for (const side of [-1, 0, 1]) {
        const u = x + Math.abs(side) * w * 0.32
        vertex(
          0.5 + u * Math.cos(a) + side * w * Math.sin(a),
          y - Math.abs(side) * w * 0.45,
          u * Math.sin(a) - side * w * Math.cos(a),
          leaf.clone().multiplyScalar((side ? 0.6 : 1.1) * (0.5 + t)),
        )
      }
      if (i < steps)
        indices.push(k, k + 3, k + 1, k + 1, k + 3, k + 4, k + 1, k + 4, k + 2, k + 2, k + 4, k + 5)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function palmMatrix([x, y, z, size], index) {
  return new THREE.Matrix4()
    .makeRotationY(index * 2.31)
    .scale(new THREE.Vector3(size, size * (1 + 0.16 * Math.sin(index * 13)), size))
    .setPosition(x, y, z)
}

function grove() {
  const trees = []
  const palm = (x, z, size) => trees.push([x, 0.16, z, size])
  for (let i = 0; i < 40; i++) {
    const a = (TAU * (i + 0.46)) / 40
    const r = 1.7 + Math.sin(i * 2.3) * 0.9
    palm((34.5 - r) * Math.cos(a), (31.5 - r) * Math.sin(a), 1 + 0.32 * Math.sin(i * 5.62))
  }
  const groves = [
    [-27.5, 3.38],
    [-25.4, -15.9],
    [-10.35, -19.4],
    [-3, -11],
    [6, -11],
    [-10.27, 3.16],
    [-10, 19],
    [-5.9, -9.1],
    [7, 1],
    [13, 1],
    [18, -1],
    [23, 1],
    [13, -12],
    [11.7, 11.4],
    [23.5, 15.3],
    [-19, 20.5],
    [17, 20.3],
    [-28.3, -5.4],
  ]
  groves.forEach(([x, z], i) => {
    palm(x, z, 1.24 + 0.18 * Math.sin(i))
    palm(x + 1, z + 1.04, 0.69)
    palm(x - 0.86, z + 0.97, 0.47)
  })

  return trees
}
export const trees = grove()
