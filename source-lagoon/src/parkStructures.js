import * as THREE from 'three'
import { floors } from './places.js'
import { TAU, curve, ribbon } from './parkGeometry.js'
import {
  paths,
  towerWall,
  flangeDistance,
  bandWidth,
  saddleWidth,
  columnRadius,
  bearingRadius,
} from './slideLayout.js'

export const ivory = '#fff9ef',
  ice = '#8df9ff',
  azure = '#0ce6ff',
  pink = '#ff39bb'
const glass = '#105379',
  steel = '#a2c7ce',
  dark = '#254a67'

export function extremeTower(site) {
  towerFrame(site)
  for (const ride of paths) {
    buildSlide(site, ride)
    for (const support of ride.supports) buildSupport(site, support)
  }
}

export function towerFrame({ add, cylinder, ring, rod, shade, shadow }) {
  const at = (y) => [-14, y, -6]
  const orbit = (r, y, a) => [-14 + r * Math.sin(a), y, -6 + r * Math.cos(a)]
  shade(-14, -6, 6)
  shadow([at(0), at(19.5)], 4.5)
  // Recessed windows leave an unobstructed view from each full-height room.
  for (const { y, accent, angle } of floors) {
    shadow([at(y), at(y + 0.22)], 7.4)
    cylinder(at(y - 0.178), 3.67, 0.35, ivory, 'shell', 3.48, 60)
    ring(at(y - 0.23), 3.613, 0.054, accent, 'light')
    // A hollow spandrel keeps the window sill outside the floor surface.
    add(
      new THREE.CylinderGeometry(3.51, 3.51, 0.413, 60, 1, true).translate(...at(y + 0.208)),
      dark,
    )
    ring(at(y + 0.438), 3.47, 0.033, steel)
    for (let n = 0; n < 12; n++) {
      const a = ((n + 0.5) * TAU) / 12 + angle
      rod(orbit(3.455, y + 0.21, a), orbit(3.455, y + 3.8, a), 0.054, steel)
    }
    ring(at(y + 3.49), 3.43, 0.047, accent, 'light')
  }
  cylinder(at(20.25), 3.94, 0.34, ivory, 'shell', 3.66, 56)
  cylinder(at(20.565), 2.25, 0.32, glass, 'lacquer', 3.76)
  ring(at(20.37), 3.94, 0.079, ice, 'light')
  ring(at(22), 3.75, 0.085, azure, 'light', 0.35)
  ring(at(22), 2.76, 0.067, pink, 'light', -0.37)
  add(new THREE.SphereGeometry(1.25, 24, 16).translate(...at(21.76)), '#04cadb', 'lacquer')
  ring(at(21.76), 1.3, 0.05, ice, 'light', 1.1)
}

const zAxis = new THREE.Vector3(0, 0, 1)

// Wrap the back face of the launch housing around the cylindrical glass wall.
// Local +Z points radially away from the tower and toward the slide.
function launchPort(add, { center, direction, radius, color, accent }) {
  const orientation = new THREE.Quaternion().setFromUnitVectors(zAxis, direction)
  const foot = Math.min(0.79, radius + 0.03)
  const wall = towerWall - 0.008
  function mount(shape, paint, material = 'shell', curveBack = false) {
    if (curveBack) {
      const pos = shape.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        if (pos.getZ(i) < wall + 0.1)
          pos.setZ(i, pos.getZ(i) + Math.sqrt(wall * wall - x * x) - wall)
      }
      shape.computeVertexNormals()
    }
    add(shape.applyQuaternion(orientation).translate(...center.toArray()), paint, material)
  }
  const end = flangeDistance + 0.11
  const housing = new THREE.CylinderGeometry(radius + 0.083, foot, end - wall, 40)
    .rotateX(Math.PI / 2)
    .translate(0, 0, (wall + end) / 2)
  mount(housing, dark, 'shell', true)
  mount(
    new THREE.TorusGeometry(foot * 0.862, 0.032, 8, 40).translate(0, 0, wall - 0.01),
    accent,
    'light',
    true,
  )
  // A sealed hatch, visible from inside instead of the tube's culled back faces.
  for (const h of [0.15, -0.105]) {
    const mark = new THREE.Shape()
    mark.moveTo(-0.255, h + 0.112)
    mark.lineTo(0, h - 0.028)
    mark.lineTo(0.255, h + 0.112)
    mark.lineTo(0.255, h + 0.016)
    mark.lineTo(0, h - 0.124)
    mark.lineTo(-0.255, h + 0.016)
    mount(
      new THREE.ShapeGeometry(mark).rotateY(Math.PI).translate(0, 0, wall - 0.017),
      ice,
      'light',
      true,
    )
  }
  for (const [offset, paint, size] of [
    [-0.23, color, 0.074],
    [-0.08, ice, 0.028],
    [0.085, ivory, 0.058],
  ]) {
    mount(
      new THREE.TorusGeometry(radius + 0.083, size, 8, 36).translate(0, 0, flangeDistance + offset),
      paint,
      paint === ice ? 'light' : 'shell',
    )
  }
}

export function buildSupport({ add, cylinder, ring, shade }, bearing) {
  const { x, y, z } = bearing.top
  cylinder([x, y / 2, z], columnRadius, y, steel, 'shell', columnRadius, 14)
  add(new THREE.SphereGeometry(bearingRadius, 10, 6).translate(x, y, z), dark)
  cylinder([x, 0.26, z], 0.25, 0.52, dark, 'shell', 0.41, 16)
  ring([x, 0.48, z], 0.253, 0.018, ice, 'light')
  shade(x, z, 1.5)
}

export function tubeWall({ path, count, radius }) {
  return new THREE.TubeGeometry(path, count * 9, radius, 18)
}

export function buildSlide({ add, ring, shade, shadow }, ride) {
  const { path, radius, count, supports, color, accent } = ride
  launchPort(add, ride)
  // Put each band on an actual tube cross-section.
  add(tubeWall(ride), color, 'lacquer')
  const samples = path.getSpacedPoints(count)
  shadow(
    samples.map((p) => p.toArray()),
    radius * 2,
  )
  for (let i = 1; i <= count; i++) {
    const p = samples[i]
    const bearing = supports.find((item) => item.index === i)
    const width = bearing ? saddleWidth : bandWidth
    const orientation = new THREE.Quaternion().setFromUnitVectors(
      zAxis,
      path.getTangentAt(i / count),
    )
    const hoop = new THREE.TorusGeometry(radius, width, 6, 20)
    hoop.applyQuaternion(orientation).translate(...p.toArray())
    const glowing = !bearing && i % 3 === 0
    add(hoop, glowing ? accent : ivory, glowing ? 'light' : 'shell')
    shade(p.x + p.y * 0.23, p.z + p.y * 0.17, 2 + p.y * 0.12, 0.25)
  }
  const lip = samples.at(-1)
  const forward = path.getTangentAt(1)
  const outlet = new THREE.CircleGeometry(radius, 32)
  outlet.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(zAxis, forward))
  add(outlet.translate(...lip.toArray()), '#073a53')
  const stream = [lip.toArray()]
  for (let j = 1; j <= 8; j++) {
    const p = lip.clone().addScaledVector(forward, j * 0.17)
    p.y -= 0.12 + 0.014 * j * j
    stream.push(p.toArray())
  }
  add(new THREE.TubeGeometry(curve(stream), 10, radius * 0.53, 14), '#10cdda', 'pool')
  const [x, , z] = stream[7]
  ring([x, 0.12, z], 0.68, 0.043, ice, 'light')
  for (let j = 0; j < 15; j++) {
    const a = j * 2.4,
      r = 0.46 + 0.18 * Math.sin(j)
    add(
      new THREE.IcosahedronGeometry(0.062 + 0.026 * Math.cos(j), 0).translate(
        x + r * Math.sin(a),
        0.21 + 0.13 * Math.sin(j * 4),
        z + r * Math.cos(a),
      ),
      ice,
      'light',
    )
  }
}

export function waveStage({ rail, rod, box, cylinder, shade, shadow }) {
  shade(0, -4, 8)
  shadow(
    [
      [-4, 2.7, -4.35],
      [4, 2.7, -4.35],
    ],
    3.25,
  )
  box([0, 1.3, -4.35], [10.6, 2.7, 3.2], glass, 0, 'lacquer')
  box([0, 2.7, -4.35], [10.9, 0.24, 3.35], ivory)
  for (let i = -5; i <= 5; i++) {
    box([i, 0.96, -2.6], [0.13, 1.82, 0.15], azure, 0, 'light')
  }
  for (let j = 0; j < 4; j++) {
    const path = Array.from({ length: 33 }, (_, i) => {
      const a = (Math.PI * i) / 32
      return [(6.25 - j * 0.31) * Math.cos(a), (6.4 - j * 0.93) * Math.sin(a), -1.75 - j * 1.19]
    })
    rail(path, 0.22, ivory)
    rail(
      path.map(([x, y, z]) => [x, y, z + 0.21]),
      0.091,
      j % 2 ? pink : ice,
      'light',
    )
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = side * (5.6 + 0.4 * i),
        z = 0.4 + i * 1.52
      cylinder([x, 0.22, z], 0.24, 0.44, ivory, 'shell', 0.32, 10)
      const coords = [
        [x, 0.42, z],
        [x - side * 0.42, 1.52, z + 0.25],
        [x - side * 1.29, 1.9, z + 0.56],
        [x - side * 2.05, 1.44, z + 0.78],
        [x - side * 2.74, 0.07, z + 1],
      ]
      rail(coords, 0.043, ice, 'light')
    }
    rod([side * 5.2, 0, -5.6], [side * 4.2, 2.8, -5.6], 0.22, steel)
  }
}

// Curved hotel overlooking the rear edge of the lagoon.
export function hotel({ add, rail, rod, shade, shadow }) {
  const arc = (r, a) => [3 + r * Math.sin(a), 3 - r * Math.cos(a)]
  const wall = (r, y, a, b) =>
    Array.from({ length: 40 }, (_, i) => {
      const [x, z] = arc(r, a + ((b - a) * i) / 39)
      return [x, y, z]
    })
  for (let i = 0; i < 5; i++) {
    const y = 1.63 * i,
      a = -0.58 + i * 0.056,
      b = 0.63 - i * 0.095
    const edge = wall(24, y, a, b)
    shadow(edge, 6.4)
    add(
      ribbon(
        edge.map(([x, , z]) => [x, z]),
        6.5,
        y + 0.17,
        false,
      ),
      ivory,
    )
    rail(wall(20.75, y, a, b), 0.19, ivory)
    rail(wall(20.75, y + 0.17, a, b), 0.045, i === 4 ? pink : ice, 'light')
    rail(wall(27.25, y, a, b), 0.18, ivory)
    for (const q of [a, b]) {
      const [x, z] = arc(24, q)
      add(new THREE.BoxGeometry(0.22, 0.34, 6.5).rotateY(-q).translate(x, y, z), ivory)
    }
    if (i === 4) {
      add(
        ribbon(
          edge.slice(3, -3).map(([x, , z]) => [x, z]),
          4,
          y + 0.2,
          false,
        ),
        '#0db4d1',
        'pool',
      )
      break
    }
    for (let j = 0; j < 24; j++) {
      const alpha = a + ((b - a) * (j + 0.5)) / 24
      const [x, z] = arc(23.9, alpha)
      add(
        new THREE.BoxGeometry((b - a) * 1.14, 1.58, 4.8).rotateY(-alpha).translate(x, y + 0.84, z),
        glass,
        'lacquer',
      )
      const [px, pz] = arc(21.45, alpha)
      rod([px, y, pz], [px, y + 1.65, pz], 0.058, ivory)
      if (!i) shade(px, pz, 4, 0.24)
    }
  }
}
