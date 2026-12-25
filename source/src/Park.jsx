import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { architecture, curve, deckSurface, ground, oval, ribbon, TAU } from './parkGeometry'
import { azure, extremeTower, hotel, ice, ivory, pink, waveStage } from './parkStructures'
import Palms from './Palms'
import PoolWater from './PoolWater'

const teak = '#b88057'
const lagoon = [
  [-5, -2.95],
  [5, -2.95],
  [5.5, 3],
  [7.8, 7.5],
  [9.7, 12],
  [10.1, 16],
  [7.1, 20.8],
  [2.5, 23.6],
  [-3.8, 22.6],
  [-8.35, 19.3],
  [-9.6, 14.5],
  [-8.9, 9.3],
  [-6.2, 4.3],
]
const splash = [
  [-24.5, 6.1],
  [-18.8, 4.99],
  [-13.6, 5.45],
  [-11.95, 10.3],
  [-12.8, 15.65],
  [-17, 18],
  [-21.8, 16.75],
  [-25.6, 12.5],
]
const river = [
  [8.1, -5.5],
  [11.1, -11.5],
  [16.5, -15.8],
  [22.6, -13.7],
  [26.9, -8.9],
  [26.8, -1.2],
  [24.6, 3.3],
  [24.3, 7.65],
  [20.4, 11.5],
  [15.4, 10.8],
  [12, 6.4],
  [10.7, 1],
]

function contour(coords) {
  return curve(
    coords.map(([x, z]) => [x, 0, z]),
    true,
  )
    .getSpacedPoints(104)
    .slice(0, -1)
    .map(({ x, z }) => [x, z])
}

function pools({ add, rail, ring, surround }) {
  for (const [path, color] of [
    [lagoon, '#04bfde'],
    [splash, '#08dae5'],
  ]) {
    const line = contour(path)
    surround(line, 0.23, path === lagoon ? '#00bfff' : '#006dff')
    add(ground(line, 0.05), color, 'pool')
    rail(
      line.map(([x, z]) => [x, 0.025, z]),
      0.23,
      ivory,
      'shell',
      true,
    )
    rail(
      line.map(([x, z]) => [x, 0.24, z]),
      0.05,
      ice,
      'light',
      true,
    )
  }
  const line = contour(river)
  surround(line, 4.2, '#00ffd7')
  add(ribbon(line, 4.78, 0.04), ivory)
  add(ribbon(line, 4.22, 0.075), ice, 'light')
  add(ribbon(line, 3.94, 0.105), '#13cbc6', 'pool')
  for (const [i, color] of [
    [3, pink],
    [12, ivory],
    [34, '#ff9d2c'],
    [37, ivory],
    [53, pink],
    [73, '#ffbd2a'],
    [77, azure],
    [94, ivory],
  ]) {
    const [x, z] = line[i]
    ring([x, 0.24, z], 0.49, 0.158, color, 'lacquer')
  }
}

function relaxation({ add, box, rod, shade, shadow, cylinder, rail }) {
  function cabana(x, z, a) {
    const local = (u, h, v) => [
      x + Math.cos(a) * u + Math.sin(a) * v,
      h,
      z + Math.cos(a) * v - Math.sin(a) * u,
    ]
    shade(x, z, 4)
    shadow([local(-0.7, 2.8, 0), local(0.7, 2.8, 0)], 3.5)
    box(local(0, 0.16, 0), [3.82, 0.33, 3.43], teak, a)
    box(local(0, 0.57, 0.16), [2.97, 0.45, 2.3], ivory, a)
    for (const i of [-1, 1]) {
      box(local(i * 0.74, 0.92, -0.49), [1.31, 0.22, 0.77], azure, a, 'lacquer')
      for (const j of [-1, 1]) {
        box(local(i * 1.6, 1.48, j * 1.23), [0.16, 2.8, 0.16], teak, a)
      }
      box(local(i * 1.6, 1.5, -0.8), [0.23, 2.4, 0.9], ivory, a)
    }
    box(local(0, 2.8, 0), [4, 0.18, 3.65], ivory, a)
    box(local(0, 2.94, 0), [3.54, 0.13, 3.4], teak, a)
    for (let j = -5; j <= 5; j++) {
      box(local(j * 0.332, 3.051, 0), [0.125, 0.094, 3.45], ivory, a)
    }
    box(local(0, 2.69, 1.78), [3.88, 0.065, 0.045], ice, a, 'light')
  }
  cabana(15.7, -9.65, -0.47)
  cabana(21, -8.63, 0.6)
  cabana(21.3, -3, 1.52)
  cabana(13.6, -4, -1.5)
  cabana(17, 5.52, -0.51)
  cabana(21, 4.7, 0.42)
  for (let i = -8; i <= 8; i++) {
    box([18.3, 0.36 - i * i * 0.003, i * 0.46 - 15.7], [2.3, 0.23, 0.43], teak)
    for (const side of [-1, 1]) {
      const x = 18.3 + side * 1.12
      if (!(i % 4))
        rod([x, 0.19, i * 0.46 - 15.7], [x, 1.1 - i * i * 0.003, i * 0.46 - 15.7], 0.044, ivory)
    }
  }
  for (const x of [17.18, 19.42])
    rail(
      [
        [x, 0.91, -19.4],
        [x, 1.12, -15.7],
        [x, 0.91, -12],
      ],
      0.058,
      ivory,
    )
  function beach(x, z, a, color) {
    const cos = Math.cos(a),
      sin = Math.sin(a)
    shade(x + 0.4, z + 0.35, 2.65, 0.54)
    for (const side of [-1, 1]) {
      const u = x + side * 0.73 * cos,
        v = z - side * 0.73 * sin
      shade(u, v, 1.44)
      box([u, 0.2, v], [0.9, 0.25, 2.15], ivory, a)
      box([u, 0.34, v], [0.71, 0.079, 2.03], color, a)
      add(
        new THREE.BoxGeometry(0.92, 0.16, 0.83)
          .rotateX(0.6)
          .rotateY(a)
          .translate(u - 0.76 * sin, 0.56, v - 0.76 * cos),
        ivory,
      )
    }
    const u = x - sin * 0.86,
      v = z - cos * 0.86
    shadow(
      [
        [u, 2.1, v],
        [u, 2.4, v],
      ],
      2.74,
    )
    cylinder([u, 1.18, v], 0.05, 2.36, teak, 'shell', 0.06, 8)
    cylinder([u, 2.29, v], 0.15, 0.52, color, 'shell', 1.55, 10)
    cylinder([u, 2.03, v], 1.55, 0.09, ivory, 'shell', 1.54, 10)
  }
  for (let j = -4; j <= 4; j++) {
    const a = j * 0.203
    beach(19.3 * Math.sin(a), 11 + 15 * Math.cos(a), Math.PI + a, j % 3 ? '#1ac2c9' : '#ff764b')
  }
  for (let j = 0; j < 4; j++) beach(-28.1 + j * 1.7, 7.4 + j * 3.18, 2.04, j % 2 ? '#ff915e' : ivory)
  for (let j = 0; j < 3; j++) beach(12.6 + j * 4.2, 16 - j * 0.33, -1.7, '#fba255')
}

function createPark() {
  const site = architecture()
  const { add, cylinder, rail } = site
  const border = oval(0, 0, 34.5, 31.5, 112)
  const { geometry: deck, map, emissive, shade, shadow, bake, surround } = deckSurface(border)
  site.shade = shade
  site.shadow = shadow
  site.surround = surround
  surround(border, 0.28, '#0376ff')
  surround(oval(-14, -6, 3.4, 3.4), 0.5, '#ff15c4')
  add(
    new THREE.CylinderGeometry(1, 0.97, 1.1, 112).scale(34.5, 1, 31.5).translate(0, -0.57, 0),
    '#466676',
  )
  for (const [h, r, color, finish] of [
    [-0.1, 0.25, ivory, 'shell'],
    [-0.34, 0.094, azure, 'light'],
  ]) {
    rail(
      border.map(([x, z]) => [x, h, z]),
      r,
      color,
      finish,
      true,
    )
  }
  pools(site)
  extremeTower(site)
  waveStage(site)
  hotel(site)
  relaxation(site)
  const trees = []
  function palm(x, z, size) {
    shade(x, z, 2.5 * size)
    shade(x + size * 1.8, z + size, 2.2 * size, 0.36)
    const crown = [x, 3.4 * size, z]
    shadow([[x, 0, z], crown], 0.23 * size)
    for (let i = 0; i < 9; i++) {
      const a = (TAU * i) / 9 + x
      shadow(
        [crown, [x + 1.48 * size * Math.cos(a), 3 * size, z + 1.48 * size * Math.sin(a)]],
        0.43 * size,
      )
    }
    cylinder([x, 0.1, z], 0.74 * size, 0.26, '#2c9954', 'shell', 0.85 * size, 10)
    trees.push([x, 0.16, z, size])
  }
  for (let i = 0; i < 40; i++) {
    const a = (TAU * (i + 0.46)) / 40
    const r = 1.7 + Math.sin(i * 2.3) * 0.9
    palm((34.5 - r) * Math.cos(a), (31.5 - r) * Math.sin(a), 1 + 0.32 * Math.sin(i * 5.62))
  }
  const groves = [
    [-27, 3],
    [-24, -15],
    [-11, -19],
    [-3, -11],
    [6, -11],
    [-11, 3],
    [-10, 19],
    [-7, -3],
    [7, 1],
    [13, 1],
    [18, -1],
    [23, 1],
    [13, -12],
    [11.7, 11.4],
    [23.5, 15.3],
    [-19, 20.5],
    [17, 20.3],
    [-27, -6],
  ]
  groves.forEach(([x, z], i) => {
    palm(x, z, 1.24 + 0.18 * Math.sin(i))
    palm(x + 1, z + 1.04, 0.69)
    palm(x - 0.86, z + 0.97, 0.47)
  })
  bake()
  return { ...site.assemble(), map, emissive, deck, trees }
}

export default function Park({ world }) {
  const park = useMemo(createPark, [])
  const lights = useRef()
  const deck = useRef()
  const shell = useRef()
  const halo = useRef()
  useFrame(() => {
    const n = world.night
    lights.current.color.setScalar(1.07 + n * 3.85)
    deck.current.color.setRGB(1 - n * 0.86, 1 - n * 0.68, 1 - n * 0.48)
    deck.current.emissiveIntensity = n * 0.62
    shell.current.color.setRGB(1 - n * 0.71, 1 - n * 0.48, 1 - n * 0.22)
    halo.current.opacity = n * 0.17
  })
  useEffect(
    () => () => {
      park.map.dispose()
      park.emissive.dispose()
    },
    [park],
  )
  return (
    <group>
      <mesh geometry={park.deck}>
        <meshStandardMaterial
          ref={deck}
          map={park.map}
          emissive="white"
          emissiveMap={park.emissive}
          roughness={0.8}
        />
      </mesh>
      <mesh geometry={park.shell}>
        <meshStandardMaterial ref={shell} vertexColors roughness={0.6} />
      </mesh>
      <mesh geometry={park.lacquer}>
        <meshStandardMaterial vertexColors roughness={0.21} metalness={0.12} />
      </mesh>
      <mesh geometry={park.light}>
        <meshBasicMaterial ref={lights} vertexColors />
      </mesh>
      <mesh geometry={park.halo}>
        <meshBasicMaterial
          ref={halo}
          vertexColors
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
      <PoolWater world={world} geometry={park.pool} />
      <Palms trees={park.trees} />
    </group>
  )
}
