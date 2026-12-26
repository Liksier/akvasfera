import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { model } from './model'
import Model from './Model'

const palette = [
  ['#cf8250', '#342335', '#f25e47', '#f6dfc4'],
  ['#ffb382', '#5e331d', '#08a2c8', '#072451'],
  ['#914932', '#22192a', '#ffd34c', '#16587c'],
  ['#ffcca2', '#cf8235', '#fa518f', '#70294b'],
  ['#b05c39', '#26131b', '#12e0c5', '#313477'],
  ['#f6ae7d', '#201b2c', '#677af2', '#f48460'],
]

// Coordinates start at the hips. +Z is the direction in which the guest faces.
export function guest(m, id, pose = 'sit') {
  const [skin, hair, shirt, shorts] = palette[id % palette.length]
  const lying = pose === 'lie',
    floating = pose === 'float',
    swim = pose === 'swim'
  const lean = lying ? -1.01 : floating ? -0.48 : -0.12
  const { at, ball, box, bar, cord } = m
  function limb(a, b, r, end, colour = skin) {
    bar(a, b, r, colour, end)
    ball(b, [end, end, end], colour, 0, 8)
  }
  at([0, 0, 0], [lean, 0, 0], () => {
    bar([0, 0.03, 0], [0, 0.43, 0], 0.137, shirt, 0.188, 14)
    ball([0, 0.41, 0], [0.227, 0.115, 0.15], shirt)
    bar([0, 0.46, 0], [0, 0.59, 0], 0.068, skin)
    at([0, 0.694, 0.015], [lying ? 0.44 : 0.05, ((id % 3) - 1) * 0.32, 0], () => {
      ball([0, 0, 0], [0.135, 0.166, 0.14], skin, 0, 16)
      ball([0, 0.088, -0.022], [0.151, 0.121, 0.156], hair, 0, 16)
      ball([0, 0.045, -0.092], [0.143, 0.145, 0.082], hair)
      ball([-0.058, 0.122, 0.08], [0.101, 0.052, 0.081], hair, [0, 0, 0.35])
      if (id % 2 === 0) ball([0, 0.17, -0.126], [0.09, 0.092, 0.09], hair)
      for (const s of [-1, 1]) {
        ball([s * 0.132, -0.015, 0], [0.024, 0.038, 0.025], skin, 0, 8)
        if (id % 3 !== 2) {
          box([s * 0.061, 0, 0.125], [0.1, 0.061, 0.036], '#0d2337', 0.016, s * 0.27)
          box([s * 0.061, 0.013, 0.143], [0.064, 0.009, 0.005], '#48b2c9', 0, s * 0.27)
          bar([s * 0.1, 0, 0.1], [s * 0.135, 0.01, 0], 0.009, '#0c2544')
        } else ball([s * 0.052, -0.002, 0.129], [0.011, 0.016, 0.009], '#251924', 0, 8)
      }
      if (id % 3 !== 2) bar([-0.039, 0, 0.131], [0.039, 0, 0.131], 0.008, '#13253c')
      ball([0, -0.034, 0.135], [0.017, 0.019, 0.014], skin, 0, 8)
      cord(
        [
          [-0.034, -0.074, 0.119],
          [0, -0.083, 0.12],
          [0.034, -0.074, 0.119],
        ],
        0.005,
        '#803538',
        5,
      )
      if (lying && id % 2) {
        ball([0, 0.106, 0], [0.16, 0.116, 0.17], '#ffd280')
        ball([0, 0.082, 0.035], [0.242, 0.02, 0.235], '#f4bb61')
      }
    })
    for (const s of [-1, 1]) {
      const arm = [s * 0.211, 0.412, 0]
      const elbow = [s * (floating || swim ? 0.45 : 0.284), floating || swim ? 0.21 : 0.16, 0.068]
      const hand = [
        s * (floating || swim ? 0.53 : 0.205),
        floating || swim ? 0.133 : 0.102,
        lying ? 0.244 : 0.312,
      ]
      limb(arm, elbow, 0.063, 0.052)
      limb(elbow, hand, 0.055, 0.039)
      ball(hand, [0.046, 0.046, 0.075], skin, 0, 8)
      bar(arm, [s * 0.235, 0.349, 0.021], 0.078, shirt, 0.074)
    }
  })
  ball([0, 0.005, 0], [0.181, 0.117, 0.155], shorts)
  for (const s of [-1, 1]) {
    const hip = [s * 0.096, 0.007, 0.03]
    const knee = [s * 0.143, lying ? 0.027 : floating ? 0.12 : swim ? -0.38 : -0.06, swim ? 0.06 : 0.432]
    const ankle = [
      s * 0.15,
      lying ? 0.002 : floating ? -0.09 : swim ? -0.81 : -0.455,
      lying ? 0.87 : floating ? 0.8 : 0.491,
    ]
    const hem = hip.map((v, i) => v + (knee[i] - v) * 0.57)
    limb(hip, knee, 0.093, 0.067)
    bar(hip, hem, 0.107, shorts, 0.094)
    limb(knee, ankle, 0.07, 0.042)
    ball(
      [ankle[0], ankle[1] + (lying ? 0.052 : -0.029), ankle[2] + 0.06],
      [0.055, 0.053, 0.121],
      skin,
      [lying ? -1 : 0, 0, 0],
      8,
    )
  }
}

const inWater = [
  [-4.1, 11.5, 0.54, 1, true],
  [3.5, 8.2, -0.5, 2, true],
  [2.9, 15.1, -0.95, 3, false],
  [4.2, 14.5, -0.93, 4, false],
  [-1.3, 19, -0.74, 0, true],
  [-6.4, 15, -0.8, 5, false],
  [-16.4, 14.3, 1.9, 2, false],
  [-18.6, 14.2, -1.2, 0, false],
  [23.6, 8.4, -1.42, 1, true],
  [9.6, -1, 0.35, 4, true],
]

function Raft({ entries, phase }) {
  const ref = useRef()
  const data = useMemo(() => {
    const m = model({ compact: true })
    for (const [x, z, a, id, ring] of entries) {
      m.at([x, x > 8 ? 0.105 : 0.055, z], a, () => {
        if (ring) {
          m.loop(
            [0, 0.09, 0],
            0.466,
            0.138,
            ['#ff874e', '#f9ca36', '#ff447e', '#74ffef', '#ea6b47'][id % 5],
          )
          m.loop([0, 0.08, 0], 0.601, 0.013, '#ffffed')
        }
        m.at([0, ring ? 0.141 : -0.215, ring ? -0.06 : 0], 0, () =>
          guest(m, id, ring ? 'float' : 'swim'),
        )
        m.loop([0, 0.037, 0], ring ? 0.69 : 0.33, 0.009, '!#adfaff', undefined, 28)
      })
    }
    return m.finish()
  }, [entries])
  useFrame(({ clock }) => {
    const time = clock.elapsedTime * 0.79 + phase
    ref.current.position.set(
      0.155 * Math.sin(time * 0.47),
      0.026 * Math.cos(time * 1.76),
      0.22 * Math.cos(time * 0.41),
    )
  })
  return (
    <group ref={ref}>
      <Model data={data} />
    </group>
  )
}
const groups = [0, 1, 2].map((i) => inWater.filter((_, j) => j % 3 === i))
export default function Swimmers() {
  return groups.map((entries, i) => <Raft key={i} entries={entries} phase={i * 2} />)
}
