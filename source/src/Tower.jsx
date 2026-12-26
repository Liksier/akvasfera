import { useMemo } from 'react'
import Model from './Model'
import { towerWall } from './slideLayout'
import { floors } from './places'
import { furnishFloor } from './floors'

function Interior({ index }) {
  const data = useMemo(() => furnishFloor(index), [index])
  const { y, accent, angle } = floors[index]
  return (
    <group position={[-14, y, -6]} rotation-y={angle}>
      <Model data={data} />
      <pointLight
        position={[-1.591, 2.843, 0.314]}
        color={index === 3 ? '#ab58ff' : '#ffe3b7'}
        intensity={index === 3 ? 8 : 15}
        distance={8}
      />
      <pointLight position={[1.635, 2.305, -0.931]} color={accent} intensity={9} distance={6} />
    </group>
  )
}

export default function Tower({ view }) {
  const floor = view?.zone === 0 ? view.place : null
  return (
    <>
      <mesh position={[-14, 10.3, -6]}>
        <cylinderGeometry args={[towerWall, towerWall, 19.65, 60, 1, true]} />
        <meshStandardMaterial
          color="#106492"
          roughness={0.19}
          metalness={0.27}
          transparent
          opacity={0.83}
          depthWrite={false}
        />
      </mesh>
      {floor != null && <Interior index={floor} />}
    </>
  )
}
