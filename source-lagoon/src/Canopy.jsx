import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { tube, trackLength } from './route'
import { random } from './noise'

function makeCanopy() {
  const positions = [],
    colors = [],
    faces = []
  const rand = random(276)
  function vertex(p, c) {
    positions.push(...p.toArray())
    colors.push(...c.toArray())
    return positions.length / 3 - 1
  }
  function strip(a, b) {
    faces.push(a, b, a + 1, b, b + 1, a + 1)
  }
  const top = new T.Vector3(0, 1, 0)
  const palette = ['#688c24', '#7ba32a', '#459341', '#9fbe35', '#1f8245', '#55a042'].map(
    (v) => new T.Color(v),
  )
  function frond(origin, forward, lateral, span, drop) {
    const green = palette[Math.floor(palette.length * rand())]
    const stem = (t) =>
      origin
        .clone()
        .addScaledVector(forward, span * t)
        .addScaledVector(top, 1.08 * Math.sin(t * Math.PI) - drop * t * t)
    for (let k = 0; k < 25; k++) {
      const t = k / 24,
        root = stem(t)
      const w = (1 - t) * 0.048 + 0.009
      const i = vertex(root.clone().addScaledVector(lateral, -w), green)
      vertex(root.clone().addScaledVector(lateral, w), green)
      if (k) strip(i - 2, i)
    }
    for (const side of [-1, 1])
      for (let k = 1; k < 29; k++) {
        const t = (k + rand() * 0.66) / 30
        const leafColor = green.clone().multiplyScalar(0.81 + rand() * 0.62)
        const tip = stem(t)
        const len = (0.42 + 0.86 * Math.pow(Math.sin(t * Math.PI), 0.6)) * (0.86 + rand() * 0.34)
        const fall = 0.25 + 0.51 * rand() + 0.32 * t
        for (let j = 0; j <= 5; j++) {
          const u = j / 5
          const p = tip
            .clone()
            .addScaledVector(forward, u * len * (0.26 + t * 0.62))
            .addScaledVector(lateral, side * len * u * (1 - 0.74 * t * t))
            .addScaledVector(top, -(fall * u * u + 0.08 * Math.sin(u * Math.PI)))
          const color = leafColor.clone().multiplyScalar(0.74 + 0.64 * u)
          const half = 0.088 * (1 - u * u)
          const i = vertex(p.clone().addScaledVector(forward, -half), color)
          vertex(p.clone().addScaledVector(top, 0.042 * (1 - u)), color)
          vertex(p.clone().addScaledVector(forward, half), color.clone().multiplyScalar(0.57))
          if (j) {
            strip(i - 3, i)
            strip(i - 2, i + 1)
          }
        }
      }
  }
  const branches = []
  function terrace(center, right, up, dir, origin, side) {
    const dark = new T.Color('#684427'),
      brown = new T.Color('#ab7643')
    const root = center
      .clone()
      .addScaledVector(right, side * 7.06)
      .addScaledVector(up, -0.71)
    // Palm planters sit on a ledge outside the flume.
    const pose = new T.Matrix4().makeBasis(right, up, dir.clone().negate())
    function put(g, tint, point) {
      g.applyMatrix4(pose).translate(...point.toArray())
      const values = []
      for (let i = 0; i < g.attributes.position.count; i++) values.push(tint.r, tint.g, tint.b)
      g.setAttribute('color', new T.Float32BufferAttribute(values, 3))
      g.deleteAttribute('uv')
      branches.push(g)
    }
    put(
      new T.BoxGeometry(3.02, 0.31, 2.44),
      new T.Color('#698c80'),
      root
        .clone()
        .addScaledVector(right, -side * 0.72)
        .addScaledVector(up, -0.17),
    )
    put(
      new T.CylinderGeometry(0.95, 0.76, 1.05, 18),
      new T.Color('#cc8b55'),
      root.clone().addScaledVector(up, 0.48),
    )
    put(
      new T.CylinderGeometry(0.98, 1.01, 0.16, 18),
      new T.Color('#ede1bf'),
      root.clone().addScaledVector(up, 1.05),
    )
    put(
      new T.CylinderGeometry(0.89, 0.89, 0.045, 18),
      new T.Color('#385632'),
      root.clone().addScaledVector(up, 1.14),
    )
    for (let j = 0; j <= 32; j++) {
      const f = j / 32
      const pos = root
        .clone()
        .lerp(origin, f)
        .addScaledVector(right, side * 0.69 * Math.sin(Math.PI * f))
      const radius = (0.32 - 0.105 * f) * (j % 2 === 1 ? 1.06 : 1)
      for (let k = 0; k <= 10; k++) {
        const a = (k * Math.PI) / 5
        const v = pos
          .clone()
          .addScaledVector(right, Math.cos(a) * radius)
          .addScaledVector(dir, Math.sin(a) * radius)
        const i = vertex(v, brown.clone().lerp(dark, j % 2 === 1 ? 0.1 : 0.56))
        if (k && j) strip(i - 12, i - 1)
      }
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4
      const p = origin
        .clone()
        .addScaledVector(up, -0.22)
        .addScaledVector(right, 0.225 * Math.cos(a))
        .addScaledVector(dir, 0.23 * Math.sin(a))
      put(new T.SphereGeometry(0.22, 8, 6), new T.Color('#7f9224'), p)
    }
  }
  const beds = []
  for (let s = 12; s < trackLength - 24; s += 28) {
    for (const side of [-1, 1]) {
      const u = (s + (side === 1 ? 4 : 0)) / trackLength
      const dir = tube.getTangentAt(u)
      const right = new T.Vector3().crossVectors(dir, top).normalize()
      const up = new T.Vector3().crossVectors(right, dir).normalize()
      const origin = tube
        .getPointAt(u)
        .addScaledVector(right, side * 6.65)
        .addScaledVector(up, 6.4 + rand() * 0.42)
      terrace(tube.getPointAt(u), right, up, dir, origin, side)
      for (const a of [-1.25, -0.74, -0.21, 0.29, 0.86, 1.34, 1.95, 2.64, 3.4, 4.15]) {
        const f = right
          .clone()
          .multiplyScalar(-side * Math.cos(a))
          .addScaledVector(dir, Math.sin(a))
          .normalize()
        const lateral = new T.Vector3().crossVectors(f, top).normalize()
        frond(origin, f, lateral, (Math.abs(a) > 1.45 ? 3.18 : 5.05) + rand() * 1.43, rand() * 0.72)
      }
    }
    const g = new T.BufferGeometry()
    g.setIndex(faces)
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.computeVertexNormals()
    beds.push({ s, geometry: mergeGeometries([g, ...branches]) })
    branches.length = positions.length = colors.length = faces.length = 0
  }
  return beds
}

export default function Canopy({ world }) {
  const beds = useMemo(makeCanopy, [])
  const group = useRef()
  useFrame(() => {
    group.current.children.forEach((m, i) => {
      const s = beds[i].s - world.distance
      m.visible = s >= -12 && s <= 85
    })
  })
  return (
    <group ref={group}>
      {beds.map(({ s, geometry }) => (
        <mesh key={s} geometry={geometry}>
          <meshStandardMaterial vertexColors roughness={0.85} side={T.DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}
