// One source of truth for the model, the camera and the touch targets.
export const floors = [
  { name: 'Лобби', accent: '#19e1d1', angle: 0.49 },
  { name: 'Тропический сад', accent: '#b2f151', angle: 2.21 },
  { name: 'Фреш-бар', accent: '#ff7450', angle: 1.16 },
  { name: 'Игровой зал', accent: '#bd69ff', angle: 1.48 },
  { name: 'Панорамный зал', accent: '#ffc779', angle: 0.64 },
].map((floor, i) => ({ ...floor, y: 0.42 + i * 4 }))

export const cabins = [
  [15.7, -9.65, -0.47, '#16bcb5', 0],
  [21, -8.63, 0.6, '#ec7456', null],
  [21.3, -3, 1.52, '#4f94e2', 1],
  [13.6, -4, -1.5, '#d79935', null],
  [16.12, 5.52, -0.46, '#238aa9', 2],
  [21.37, 4.7, 0.37, '#d25775', null],
].map(([x, z, angle, accent, guest]) => ({ x, z, angle, accent, guest }))

export const poolViews = [
  { name: 'С поверхности воды', eye: [1.5, 0.83, 17.9], heading: -0.22, tilt: 0.1 },
  { name: 'На шезлонге', eye: [0.72, 1.13, 26.45], heading: -0.12, tilt: -0.005 },
  { name: 'У фонтана', eye: [-3.3, 1.42, 1.7], heading: Math.PI - 0.4, tilt: -0.18 },
]
export const places = [floors, poolViews, cabins]
export const firstPlace = [4, 0, 4]
const slugs = ['tower', 'pool', 'cabins']

export function viewHash({ zone, place, outside }) {
  const zoneHash = '#' + slugs[zone]
  if (place == null) return zoneHash
  return zoneHash + '-' + (place + 1) + (outside ? '-view' : '')
}

export function parseViewHash(hash) {
  const match = /^#([a-z]+)(?:-([1-6])(-view)?)?$/.exec(hash)
  if (!match) return null
  const zone = slugs.indexOf(match[1])
  const place = match[2] ? Number(match[2]) - 1 : null
  if (zone < 0 || (place !== null && place >= places[zone].length)) return null
  return { zone, place, outside: Boolean(match[3]) && zone !== 1 }
}

export const localToWorld = (x, z, a, u, y, v) => [
  x + Math.cos(a) * u + Math.sin(a) * v,
  y,
  z + Math.cos(a) * v - Math.sin(a) * u,
]
