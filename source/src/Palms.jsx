import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { palmMatrix, palmGeometry } from './planting'

export default function Palms({ trees, distant }) {
  const ref = useRef()
  const geometry = useMemo(() => palmGeometry(distant), [distant])
  useLayoutEffect(() => {
    trees.forEach((tree, i) => ref.current.setMatrixAt(i, palmMatrix(tree, i)))
    ref.current.instanceMatrix.needsUpdate = true
    ref.current.computeBoundingSphere()
    return () => geometry.dispose()
  }, [trees, geometry])
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, trees.length]}>
      <meshStandardMaterial side={THREE.DoubleSide} vertexColors roughness={0.75} />
    </instancedMesh>
  )
}
