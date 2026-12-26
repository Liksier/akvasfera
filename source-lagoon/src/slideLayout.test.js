import test from 'node:test'
import assert from 'node:assert/strict'
import { CylinderGeometry, Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { MeshBVH } from 'three-mesh-bvh'
import { architecture } from './parkGeometry.js'
import { buildSlide, buildSupport, hotel, towerFrame, tubeWall, waveStage } from './parkStructures.js'
import { paths, towerWall, saddleWidth } from './slideLayout.js'
import { palmGeometry, palmMatrix, trees } from './planting.js'

// Reuse the meshes sent to WebGL, without the deck texture or the additive glow.
function mesh(draw) {
  const site = { ...architecture(), shade() {}, shadow() {} }
  draw(site)
  const { halo, ...solid } = site.assemble()
  const geometry = mergeGeometries(Object.values(solid))
  geometry.boundsTree = new MeshBVH(geometry)
  return geometry
}
const identity = new Matrix4()
const hits = (a, b, matrix = identity) => a.boundsTree.intersectsGeometry(b, matrix)
const slides = paths.map((ride) => mesh((site) => buildSlide(site, ride)))
const walls = paths.map(tubeWall)
const buildings = mesh((site) => {
  towerFrame(site)
  waveStage(site)
  hotel(site)
})
const windows = new CylinderGeometry(towerWall, towerWall, 19.65, 60, 1, true).translate(-14, 10.3, -6)
const palm = palmGeometry()
const distantPalm = palmGeometry(true)
for (const g of [palm, distantPalm, windows, ...walls]) g.boundsTree = new MeshBVH(g)

function clearOfPark(geometry, label) {
  assert.ok(!hits(geometry, buildings), label + ' hits a building or tower frame')
  trees.forEach((tree, i) => {
    const transform = palmMatrix(tree, i)
    assert.ok(!hits(geometry, palm, transform), label + ' hits palm ' + i)
    assert.ok(!hits(geometry, distantPalm, transform), label + ' hits distant palm ' + i)
  })
}

for (const [i, ride] of paths.entries()) {
  const { name, path, radius } = ride
  test(name + ' slide is connected to the tower and clears the other structures', () => {
    const slide = slides[i]
    assert.ok(hits(slide, windows), 'gap at tower wall')
    clearOfPark(slide, name)
    for (let j = i + 1; j < paths.length; j++) {
      assert.ok(!hits(slide, slides[j]), name + ' crosses ' + paths[j].name)
    }
  })
  test(name + ' stays clear at bends and descends continuously', () => {
    const step = 0.0001,
      p = new Vector3(),
      q = new Vector3()
    for (let k = 1; k < 1 / step; k++) {
      const u = k * step,
        a = path.getTangent(u - step),
        b = path.getTangent(u + step)
      const arc = path.getPoint(u - step, p).distanceTo(path.getPoint(u + step, q))
      assert.ok(p.y >= q.y, 'uphill segment at ' + u)
      assert.ok(arc > (radius + saddleWidth) * a.angleTo(b), 'folded wall at ' + u)
    }
  })
  test(name + ' supports meet their bands without piercing any pipe', () => {
    for (const post of ride.supports) {
      const support = mesh((site) => buildSupport(site, post))
      const label = name + ' post ' + post.index
      clearOfPark(support, label)
      assert.ok(hits(support, slides[i]), label + ' misses its band')
      for (const [j, other] of paths.entries()) {
        assert.ok(!hits(support, i === j ? walls[j] : slides[j]), label + ' cuts through ' + other.name)
      }
    }
  })
}
