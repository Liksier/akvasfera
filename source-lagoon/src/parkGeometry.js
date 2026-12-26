import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const TAU = 2 * Math.PI
export const point = ([x, y, z]) => new THREE.Vector3(x, y, z)
export const curve = (points, loop = false) => new THREE.CatmullRomCurve3(points.map(point), loop)

export function oval(x, z, rx, rz, n = 80) {
  return Array.from({ length: n }, (_, i) => {
    const a = (TAU * i) / n
    return [x + rx * Math.cos(a), z + rz * Math.sin(a)]
  })
}

// A horizontal ribbon following the centre line, for the river and the balconies.
export function ribbon(path, width, y, closed = true) {
  const vertices = [],
    indices = []
  const n = path.length
  for (let i = 0; i < n; i++) {
    const a = path[closed ? (i + n - 1) % n : Math.max(0, i - 1)]
    const b = path[closed ? (i + 1) % n : Math.min(n - 1, i + 1)]
    const dx = b[0] - a[0],
      dz = b[1] - a[1]
    const s = width / (2 * Math.hypot(dx, dz))
    const [x, z] = path[i]
    vertices.push(x - s * dz, y, z + s * dx, x + s * dz, y, z - s * dx)
    if (i < n - 1 || closed) {
      const j = 2 * i,
        k = (j + 2) % (2 * n)
      indices.push(j, k, j + 1, j + 1, k, k + 1)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function ground(path, y) {
  return new THREE.ShapeGeometry(new THREE.Shape(path.map(([x, z]) => new THREE.Vector2(x, -z))))
    .rotateX(-Math.PI / 2)
    .translate(0, y, 0)
}

// Vertex colours let the static scenery share one draw call per finish.
export function architecture() {
  const parts = { shell: [], lacquer: [], light: [], halo: [], pool: [] }
  function add(shape, color, finish = 'shell') {
    const count = shape.attributes.position.count
    const c = new THREE.Color(color)
    const colors = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) c.toArray(colors, i * 3)
    shape.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    shape.deleteAttribute('uv')
    if (!shape.index) shape.setIndex(Array.from({ length: count }, (_, i) => i))
    parts[finish].push(shape)
  }
  function box([x, y, z], [sx, sy, sz], color, yaw = 0, finish) {
    add(new THREE.BoxGeometry(sx, sy, sz).rotateY(yaw).translate(x, y, z), color, finish)
  }
  function cylinder([x, y, z], radius, height, color, finish, bottom = radius, sides = 32) {
    add(new THREE.CylinderGeometry(radius, bottom, height, sides).translate(x, y, z), color, finish)
  }
  function rod(a, b, radius, color, finish) {
    const dir = point(b).sub(point(a)),
      center = point(a).lerp(point(b), 0.5)
    const shape = new THREE.CylinderGeometry(radius, radius, dir.length(), 6, 1, true)
    shape.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()),
    )
    add(shape.translate(center.x, center.y, center.z), color, finish)
  }
  function rail(points, radius, color, finish, loop = false, sides = 6) {
    const path = curve(points, loop)
    const segments = Math.max(points.length, 16)
    add(new THREE.TubeGeometry(path, segments, radius, sides, loop), color, finish)
    if (finish === 'light' && radius > 0.05) {
      add(new THREE.TubeGeometry(path, segments, radius * 3, 5, loop), color, 'halo')
    }
  }
  function ring([x, y, z], radius, thickness, color, finish, angle = 0) {
    const sides = radius < 0.35 ? 12 : radius < 1 ? 20 : 40
    add(
      new THREE.TorusGeometry(radius, thickness, thickness < 0.06 ? 4 : 6, sides)
        .rotateX(Math.PI / 2)
        .rotateZ(angle)
        .translate(x, y, z),
      color,
      finish,
    )
    if (finish === 'light' && thickness > 0.06) {
      add(
        new THREE.TorusGeometry(radius, thickness * 3.3, 4, sides)
          .rotateX(Math.PI / 2)
          .rotateZ(angle)
          .translate(x, y, z),
        color,
        'halo',
      )
    }
  }
  function assemble() {
    return Object.fromEntries(
      Object.entries(parts)
        .filter(([, list]) => list.length)
        .map(([key, list]) => [key, mergeGeometries(list)]),
    )
  }
  return { add, box, cylinder, rod, rail, ring, assemble }
}

// Bake small contact shadows into the deck, keeping the lights shadow-map free.
export function deckSurface(outline) {
  const res = matchMedia('(pointer: coarse)').matches ? 1024 : 1536
  const density = (21 * res) / 1536
  const tile = document.createElement('canvas')
  tile.width = tile.height = res
  const ctx = tile.getContext('2d')
  ctx.translate(res / 2, res / 2)
  ctx.scale(density, density)
  ctx.fillStyle = '#ecdac7'
  ctx.fillRect(-37, -37, 74, 74)
  ctx.strokeStyle = '#bdaa98'
  ctx.lineWidth = 0.04
  for (let i = -36; i <= 36; i++) {
    ctx.moveTo(i, -36)
    ctx.lineTo(i, 36)
    ctx.moveTo(-36, i)
    ctx.lineTo(36, i)
  }
  ctx.stroke()
  const shadows = document.createElement('canvas')
  shadows.width = shadows.height = tile.width
  const pen = shadows.getContext('2d')
  pen.setTransform(ctx.getTransform())
  pen.lineCap = pen.lineJoin = 'round'
  pen.strokeStyle = '#022946'
  // Directional silhouettes use the same angle as the sun.
  function shadow(path, width) {
    pen.beginPath()
    pen.lineWidth = width
    for (const [x, y, z] of path) pen.lineTo(x + y * 0.75, z + y * 0.5)
    pen.stroke()
  }
  function bake() {
    ctx.resetTransform()
    ctx.filter = 'blur(' + (2.2 * res) / 1536 + 'px)'
    ctx.globalAlpha = 0.42
    ctx.drawImage(shadows, 0, 0)
  }
  function shade(x, z, radius, softness = 0.6) {
    const gradient = ctx.createRadialGradient(x, z, 0, x, z, radius)
    gradient.addColorStop(0, 'rgba(14,46,68,' + softness + ')')
    gradient.addColorStop(1, 'rgba(14,46,68,0)')
    ctx.fillStyle = gradient
    ctx.fillRect(x - radius, z - radius, 2 * radius, 2 * radius)
  }
  const geometry = ground(outline, 0)
  const attr = geometry.attributes
  for (let i = 0; i < attr.uv.count; ++i) {
    attr.uv.setXY(
      i,
      0.5 + (attr.position.getX(i) * 21) / 1536,
      0.5 - (attr.position.getZ(i) * 21) / 1536,
    )
  }
  const map = new THREE.CanvasTexture(tile)
  map.colorSpace = THREE.SRGBColorSpace

  const glow = document.createElement('canvas')
  glow.width = glow.height = res / 2
  const led = glow.getContext('2d')
  led.fillRect(0, 0, res / 2, res / 2)
  led.translate(res / 4, res / 4)
  led.scale(density / 2, density / 2)
  led.globalCompositeOperation = 'lighter'
  led.lineJoin = 'round'
  function surround(path, width, color) {
    led.beginPath()
    for (const [x, z] of path) led.lineTo(x, z)
    led.closePath()
    led.strokeStyle = color
    for (let i = 1; i <= 12; i++) {
      led.lineWidth = width + i * 0.35
      led.globalAlpha = 0.125 - i * 0.009
      led.stroke()
    }
  }
  const emissive = new THREE.CanvasTexture(glow)
  return { geometry, map, emissive, shade, shadow, bake, surround }
}
