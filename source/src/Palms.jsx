import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { TAU } from './parkGeometry'

// One bent trunk and a crown of pinnae, reused at different orientations and scales.
function palmGeometry() {
  const p = [],
    colors = [],
    indices = []
  const vertex = (x, y, z, color) => {
    p.push(x, y, z)
    colors.push(color.r, color.g, color.b)
  }
  for (let i = 0; i <= 7; i++) {
    const t = i / 7,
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
      if (i < 7) indices.push(k, next, k + 6, next, next + 6, k + 6)
    }
  }
  for (let l = 0; l < 12; l++) {
    const a = l * 2.4,
      length = 2.05 - l * 0.06,
      lift = 0.64 + l * 0.16
    const leaf = new THREE.Color(['#09815d', '#47ae4b', '#1d994d', '#84be4e'][l % 4])
    for (let i = 0; i <= 10; i++) {
      const t = i / 10,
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
      if (i < 10)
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

export default function Palms({ trees }) {
  const ref = useRef()
  const geometry = useMemo(palmGeometry, [])
  useLayoutEffect(() => {
    const item = new THREE.Object3D()
    trees.forEach(([x, y, z, size], i) => {
      item.position.set(x, y, z)
      item.rotation.y = i * 2.31
      item.scale.set(size, size * (1 + 0.16 * Math.sin(i * 13)), size)
      item.updateMatrix()
      ref.current.setMatrixAt(i, item.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.computeBoundingSphere()
  }, [trees])
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, trees.length]}>
      <meshStandardMaterial side={THREE.DoubleSide} vertexColors roughness={0.75} />
    </instancedMesh>
  )
}
