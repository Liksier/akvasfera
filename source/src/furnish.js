import { TAU } from './parkGeometry'

export const ivory = '#fff1db',
  wood = '#ae6543',
  brass = '#d6994f',
  ink = '#122339'
export function plant(m, x, z, height, y = 0, pot = ivory) {
  const scale = height / 1.65
  m.at([x, y, z], 0, () => {
    m.shadow(0, 0, 0, 0.28 * scale)
    m.cyl([0, 0.215 * scale, 0], 0.225 * scale, 0.43 * scale, pot, 0.155 * scale)
    m.cyl([0, 0.427 * scale, 0], 0.228 * scale, 0.045 * scale, brass)
    m.cyl([0, 0.457 * scale, 0], 0.208 * scale, 0.018 * scale, '#522c21')
    for (let i = 0; i < 10; i++) {
      const angle = i * 2.4
      const tip = (1.1 + (0.57 * i) / 9) * scale
      const reach = (0.5 - 0.029 * i) * scale
      m.at([0, 0, 0], angle, () => {
        m.bar([0, 0.424 * scale, 0], [0, tip - 0.25 * scale, reach * 0.64], 0.012 * scale, '#296441')
        m.ball(
          [0, tip - 0.25 * scale, reach * 0.69],
          [0.103 * scale, 0.328 * scale, 0.028 * scale],
          ['#148d5b', '#1e694c', '#6cad55', '#25986d'][i % 4],
          [0.87 - 0.073 * i, 0, 0.14],
          8,
        )
      })
    }
  })
}
export function sofa(m, width, c, trim = wood) {
  const n = Math.max(2, Math.round(width / 0.86))
  m.shadow(0, 0, 0, width * 0.58, 0.58)
  m.box([0, 0.165, 0], [width, 0.2, 0.84], trim, 0.05)
  m.box([0, 0.55, -0.341], [width, 0.794, 0.245], c, 0.085, [-0.1, 0, 0])
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.5 - n * 0.5) * (width - 0.18)) / n
    m.box([x, 0.345, 0.078], [(width - 0.18) / n - 0.012, 0.236, 0.716], c, 0.08)
    m.box([x, 0.672, -0.18], [(width - 0.18) / n - 0.02, 0.495, 0.18], c, 0.066, [-0.17, 0, 0])
  }
  for (const s of [-1, 1]) m.box([s * (width / 2 - 0.081), 0.4, 0], [0.185, 0.476, 0.876], c, 0.066)
}
export function pillow(m, x, c) {
  m.box([x, 0.674, 0.033], [0.446, 0.434, 0.185], c, 0.086, [
    -0.28,
    -0.3 * Math.sign(x),
    0.21 * Math.sign(x),
  ])
}
export function drink(m, x, y, z, c) {
  m.cyl([x, y + 0.091, z], 0.062, 0.182, c, 0.045, 16)
  m.cyl([x, y + 0.18, z], 0.065, 0.014, ivory, 0.065, 16)
  m.bar([x, y + 0.18, z], [x + 0.036, y + 0.29, z], 0.006, ivory)
  m.ball([x - 0.049, y + 0.2, z], [0.045, 0.045, 0.009], '#93d051')
}
export function table(m, x, z, r, top = wood, h = 0.4) {
  m.shadow(x, 0, z, r * 0.96)
  m.cyl([x, h * 0.49, z], r * 0.45, h * 0.93, brass, r * 0.61)
  m.cyl([x, h - 0.045, z], r, 0.066, top, r * 0.95, 40)
  m.loop([x, h - 0.055, z], r, 0.011, brass)
}
export function pendant(m, x, z, y, ceiling, r = 0.19, lamp = '!#ffdfa0') {
  m.bar([x, ceiling, z], [x, y + r, z], 0.011, ink)
  m.cyl([x, y + r, z], r * 0.33, 0.09, brass)
  m.ball([x, y, z], [r, r, r], lamp)
}
export function rug(m, r, c, edge) {
  m.cyl([0, 0.008, 0], r, 0.014, c, r, 64)
  for (const t of [r - 0.04, r - 0.12]) m.loop([0, 0.016, 0], t, 0.009, edge)
}
export function orbChair(m) {
  m.shadow(0, 0.02, 0, 0.716, 0.61)
  m.bar([0, 3.65, 0], [0, 2.22, 0], 0.024, brass)
  for (let i = 0; i < 17; i++) {
    const a = (i / 16 - 0.5) * Math.PI * 1.26
    m.at([0, 0, 0], a, () =>
      m.cord(
        [
          [0, 2.25, 0],
          [0, 1.91, -0.61],
          [0, 1.24, -0.753],
          [0, 0.664, -0.64],
          [0, 0.493, 0],
        ],
        0.022,
        '#c58245',
      ),
    )
  }
  m.loop([0, 0.589, 0], 0.57, 0.057, wood)
  m.ball([0, 0.61, 0], [0.64, 0.14, 0.62], ivory, 0, 22)
  m.ball([0, 0.95, -0.423], [0.45, 0.49, 0.16], '#86bc73', [-0.33, 0, 0])
}
export function canopy(m, y, r, c) {
  for (let i = 0; i < 12; i++) {
    m.at([0, y, 0], (i * TAU) / 12, () => m.box([0, 0, 2.56], [0.089, 0.095, 1.8], c))
  }
  m.loop([0, y - 0.04, 0], r, 0.027, '!#ffdd99')
}
