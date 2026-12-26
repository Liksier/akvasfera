import { useMemo } from 'react'
import Model from './Model'
import { model } from './model'
import { cabins } from './places'
import { plant, sofa, pillow, pendant, drink, table, ivory, brass, wood } from './furnish'
import { guest } from './Guests'

function addCabin(m, i, distant = false) {
  const { x, z, angle, accent, guest: id } = cabins[i]
  m.at([x, 0, z], angle, () => {
    m.box([0, 0.145, 0], [3.86, 0.29, 3.43], '#743f2b')
    for (let j = -7; j <= 7; j++)
      m.box([j * 0.25, 0.304, 0], [0.244, 0.035, 3.4], j % 2 ? '#b47343' : '#c48255')
    m.box([0, 0.2, 1.72], [3.67, 0.036, 0.02], '!' + accent)
    for (const s of [-1, 1]) {
      for (const j of [-1, 1]) m.box([s * 1.68, 1.54, j * 1.42], [0.133, 2.53, 0.133], wood)
      // Pleats only become visible from the river.
      if (distant) m.box([s * 1.6, 1.55, -1.29], [0.17, 2.28, 0.46], ivory)
      else
        for (let k = 0; k < 7; k++) {
          const x = s * (1.6 + 0.035 * (k % 2))
          m.cord(
            [
              [x, 0.38, -1.43 + k * 0.116],
              [x, 1.29, -1.32 + k * 0.044],
              [x, 1.62, -1.35 + k * 0.068],
              [x, 2.72, -1.56 + k * 0.204],
            ],
            0.069,
            k % 2 ? '#f0dcc5' : ivory,
            10,
          )
        }
      m.box([s * 1.6, 1.29, -1.195], [0.249, 0.09, 0.432], brass, 0.024)
      m.box([s * 1.666, 2.523, 0], [0.161, 0.18, 3.382], wood)
    }
    m.box([0, 2.76, 0], [3.89, 0.17, 3.596], ivory)
    m.box([0, 2.896, 0], [3.74, 0.15, 3.42], wood)
    for (let j = -6; j <= 6; j++) m.box([j * 0.29, 3.017, 0], [0.124, 0.095, 3.46], ivory)
    m.box([0, 2.639, 1.68], [3.75, 0.056, 0.055], '!' + accent)
    if (!distant)
      for (let j = -7; j <= 7; j++)
        m.box([0, 2.62, j * 0.217], [3.5, 0.069, 0.141], j % 2 ? '#ae6e42' : '#c9985e')
    if (distant) m.box([0, 1.06, -1.496], [2.76, 1.45, 0.09], wood)
    else for (let j = -10; j <= 10; j++) m.box([j * 0.134, 1.06, -1.496], [0.079, 1.45, 0.09], wood)
    m.box([0, 1.798, -1.49], [2.86, 0.08, 0.12], brass)
    m.box([0, 1.835, -1.504], [2.74, 0.038, 0.077], '!#ffeabb')
    m.at([0, 0.322, -0.834], 0, () => {
      sofa(m, 2.68, i % 2 ? ivory : '#ece4d7')
      pillow(m, -0.95, accent)
      pillow(m, 0.95, accent)
      if (id !== null) m.at([0.427, 0.55, 0.158], -0.28, () => guest(m, id))
    })
    if (distant) return
    m.at([0, 0.322, 0.324], 0, () => {
      m.box([0, 0.007, 0], [2.31, 0.012, 1.33], accent)
      for (const s of [-1, 1]) m.box([0, 0.017, s * 0.6], [2.2, 0.013, 0.022], ivory)
      table(m, -0.19, 0, 0.424, ivory)
      drink(m, -0.32, 0.39, 0.01, '#ff973e')
      drink(m, -0.085, 0.39, -0.12, '#ed6863')
      plant(m, -1.32, -0.07, 1.22, 0, accent)
      m.cyl([1.02, 0.246, 0.178], 0.339, 0.42, accent)
      m.cyl([1.02, 0.464, 0.178], 0.346, 0.064, ivory)
      m.loop([1.02, 0.115, 0.178], 0.34, 0.018, brass)
    })
    pendant(m, -0.872, -0.72, 2.143, 2.7, 0.153)
    pendant(m, -0.515, -0.72, 2.276, 2.7, 0.103)
  })
}

// Only the cabin being explored needs full-size upholstery and curtain meshes.
function Cabin({ index, active }) {
  const data = useMemo(() => {
    const m = model({ compact: !active })
    if (index === undefined) cabins.forEach((_, i) => addCabin(m, i, true))
    else addCabin(m, index)
    return m.finish()
  }, [index, active])
  return <Model data={data} />
}

export default function Cabanas({ selected, distant }) {
  if (distant) return <Cabin />
  return cabins.map((_, i) => <Cabin key={i} index={i} active={selected === i} />)
}
