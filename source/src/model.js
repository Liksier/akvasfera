import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Bake local transforms and vertex colours once. A whole room uses only three
// batches (solid objects, self-lit strips and contact shadows) plus its signs.
export function model({ compact = false } = {}) {
  const batches = { solid: [], lit: [], shadows: [] },
    signs = []
  let matrix = new T.Matrix4()
  function pose(pos, rotation = 0) {
    const rot = Array.isArray(rotation) ? rotation : [0, rotation, 0]
    return new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot, 'YXZ')).setPosition(...pos)
  }
  function at(p, r, fn) {
    const parent = matrix
    matrix = matrix.clone().multiply(pose(p, r))
    fn()
    matrix = parent
  }
  function put(g, c, kind) {
    if (c.startsWith('!')) {
      kind = 'lit'
      c = c.slice(1)
    }
    g.applyMatrix4(matrix)
    const n = g.attributes.position.count,
      rgb = new T.Color(c),
      values = new Float32Array(3 * n)
    for (let i = 0; i < n; i++) rgb.toArray(values, i * 3)
    g.setAttribute('color', new T.BufferAttribute(values, 3))
    g.deleteAttribute('uv')
    if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i))
    batches[kind || 'solid'].push(g)
  }
  function box(p, size, c, r = 0, rot = 0) {
    const g = r && !compact ? new RoundedBoxGeometry(...size, 1, r) : new T.BoxGeometry(...size)
    put(g.applyMatrix4(pose(p, rot)), c)
  }
  function ball(p, size, c, rot = 0, n = 12) {
    if (compact) n = n > 12 ? 10 : 7
    put(
      new T.SphereGeometry(1, n, Math.max(compact ? 4 : 6, Math.floor(n / 2)))
        .scale(...size)
        .applyMatrix4(pose(p, rot)),
      c,
    )
  }
  function cyl(p, r, h, c, bottom = r, n = 24) {
    put(new T.CylinderGeometry(r, bottom, h, compact ? Math.min(12, n) : n).translate(...p), c)
  }
  function bar(a, b, r, c, r2 = r, n = 10) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b)
    const d = end.clone().sub(start),
      mid = start.addScaledVector(d, 0.5)
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize())
    put(
      new T.CylinderGeometry(r2, r, d.length(), compact ? 6 : n)
        .applyQuaternion(q)
        .translate(...mid.toArray()),
      c,
    )
  }
  function loop(p, r, t, c, rot = [Math.PI / 2, 0, 0], n = 48) {
    put(
      new T.TorusGeometry(r, t, compact ? 5 : 6, compact ? Math.min(n, 28) : n).applyMatrix4(
        pose(p, rot),
      ),
      c,
    )
  }
  function cord(coords, r, c, steps = 12) {
    const curve = new T.CatmullRomCurve3(coords.map((p) => new T.Vector3(...p)))
    put(new T.TubeGeometry(curve, compact ? Math.min(steps, 5) : steps, r, compact ? 4 : 6), c)
  }
  function shadow(x, y, z, w, d = w) {
    put(
      new T.CircleGeometry(1, 24)
        .rotateX(-Math.PI / 2)
        .scale(w, 1, d)
        .translate(x, y + 0.004, z),
      '#081122',
      'shadows',
    )
  }
  function sign(p, size, word, ink, bg, rot = 0, design = 'text') {
    const transform = matrix.clone().multiply(pose(p, rot))
    signs.push({ transform, word, size, ink, bg, design })
  }
  function finish() {
    const result = { signs }
    for (const [key, list] of Object.entries(batches)) {
      if (list.length) result[key] = mergeGeometries(list)
      list.length = 0
    }
    return result
  }
  return { at, put, box, ball, cyl, bar, loop, cord, shadow, sign, finish }
}
