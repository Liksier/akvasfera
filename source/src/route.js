import { CatmullRomCurve3, Vector3 } from 'three'

export const curve = (points) => new CatmullRomCurve3(points.map((p) => new Vector3(...p)))
export const tube = curve([
  [0, 89, 232],
  [0, 86, 216],
  [3, 83, 202],
  [18, 80, 190],
  [38, 72, 176],
  [46, 62, 158],
  [30, 48, 140],
  [6, 44, 145],
  [-24, 39, 150],
  [-44, 32, 130],
  [-40, 26, 105],
  [-21, 24, 77],
  [-18, 22, 59],
  [-13, 20, 43],
])
tube.arcLengthDivisions = 1600
export const trackLength = tube.getLength()
export const startAt = 5
export const radius = 4.35

export const stages = [
  { label: 'Спуск', to: 0 },
  { label: 'Панорама', to: 0.5 },
  { label: 'Зоны парка', to: 0.74 },
  { label: 'Билеты', to: 1 },
]
export const zones = [
  {
    name: 'Экстрим-башня',
    point: [-14, 21, -6],
    eye: [-1, 20, 17],
    target: [-14, 11, -6],
    description: 'Старт над парком, крутой вираж вокруг башни и финиш в открытом бассейне.',
    length: 248,
    temp: 26,
    depth: '1,2',
  },
  {
    name: 'Волновой бассейн',
    point: [0, 3, 12],
    eye: [6, 13, 30],
    target: [0, 0, 10],
    description: 'От мелководья у берега до настоящих гребней волн в глубине лагуны.',
    temp: 28,
    depth: '1,8',
  },
  {
    name: 'Ленивая река & VIP-кабаны',
    point: [15, 5, -4],
    eye: [29, 13, 9],
    target: [15, 0, -4],
    description: 'Спокойное течение мимо пальм и приватных домиков с видом на воду.',
    length: 320,
    temp: 29,
    depth: '1,0',
  },
]
