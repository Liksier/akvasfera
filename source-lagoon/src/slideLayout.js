import { Vector3 } from 'three'
import { curve } from './parkGeometry.js'
import { floors } from './places.js'

export const towerWall = 3.44
export const flangeDistance = 4.48
export const bandWidth = 0.048
export const saddleWidth = 0.105
export const columnRadius = 0.135
export const bearingRadius = 0.165

// Ports line up with the middle of a window bay. The first run is radial,
// with a shallow downward pitch inside the mounting flange.
const routes = [
  {
    name: 'pink',
    color: '#fa147c',
    accent: '#ff39bb',
    radius: 0.81,
    floor: 4,
    bay: 3,
    points: [
      [-7.2, 17.64, -11.4],
      [-6.4, 17, -15.1],
      [-11, 15.7, -19.5],
      [-20, 14.8, -18],
      [-26, 13, -13],
      [-27, 11, -5],
      [-27, 9.8, 2.35],
      [-20, 8, 6],
      [-11, 7.25, 4.8],
      [-7.15, 6.6, 2.3],
      [-7.0, 5.55, -1.75],
      [-10.25, 4.9, -2.03],
      [-13, 4.2, -0.6],
      [-15, 3.6, 1.15],
      [-15, 2.0, 5.9],
      [-16, 1.04, 8.2],
    ],
    posts: [2, 5, 8, 11, 14, 19, 22, 25],
  },
  {
    name: 'blue',
    color: '#009efb',
    accent: '#0ce6ff',
    radius: 0.73,
    floor: 3,
    bay: -6,
    points: [
      [-22.5, 13.65, -5.58],
      [-21.45, 13.37, -2.35],
      [-18, 13, 1],
      [-12, 12.2, 1.5],
      [-8, 11.5, -3],
      [-10, 9.42, -11],
      [-16, 7.74, -14.4],
      [-21, 6.91, -12.5],
      [-23, 6.25, -6],
      [-21.5, 5.2, 0],
      [-18.8, 2.35, 6],
      [-19, 1.35, 8.8],
      [-19, 0.95, 10.7],
    ],
    posts: [4, 8, 11, 15, 18],
  },
  {
    name: 'orange',
    color: '#ff9f13',
    accent: '#ffbf3e',
    radius: 0.67,
    floor: 2,
    bay: 5,
    points: [
      [-19.4, 9.92, -11.85],
      [-23.94, 9.12, -11.6],
      [-25.8, 8.15, -7],
      [-25.5, 6.54, 0.25],
      [-23.2, 4.45, 3.8],
      [-22, 1.8, 7.2],
      [-22, 0.91, 10],
    ],
    posts: [3, 6, 8],
  },
]

function column(path, radius, u, index) {
  // The column stops at the bottom of a load-bearing band, outside the tube.
  const normal = new Vector3(0, -1, 0).projectOnPlane(path.getTangentAt(u)).normalize()
  const top = path.getPointAt(u).addScaledVector(normal, radius + saddleWidth + 0.115)
  return { index, u, top, bottom: new Vector3(top.x, 0, top.z) }
}

export const paths = routes.map(({ floor, bay, points, posts, ...spec }) => {
  const level = floors[floor]
  const angle = level.angle + (bay * Math.PI) / 6
  const direction = new Vector3(Math.sin(angle), 0, Math.cos(angle))
  const center = new Vector3(-14, level.y + 1.74, -6)
  const start = center.clone().addScaledVector(direction, flangeDistance)
  const guide = start.clone().addScaledVector(direction, 1.65)
  guide.y -= 0.1
  let polygon = [start, guide, ...points.map((p) => new Vector3(...p))]
  // Round the control polygon before interpolation to keep the inner wall
  // of each tight turn from folding back through itself.
  for (let round = 0; round < 3; round++) {
    const rounded = [start]
    for (let i = 1; i < polygon.length; i++) {
      const prev = polygon[i - 1],
        next = polygon[i]
      rounded.push(prev.clone().lerp(next, 0.25), prev.clone().lerp(next, 0.75))
    }
    rounded.push(polygon.at(-1))
    polygon = rounded
  }
  const path = curve(polygon.map((p) => p.toArray()))
  path.arcLengthDivisions = 1200
  const count = Math.ceil(path.getLength() / 3.25)
  const supports = posts.map((index) => column(path, spec.radius, index / count, index))
  return { ...spec, path, count, supports, center, direction }
})
