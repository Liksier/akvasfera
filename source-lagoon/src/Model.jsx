import { useEffect, useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'

function print({ word, ink, bg, size, design }) {
  const canvas = document.createElement('canvas')
  const w = (canvas.width = 768),
    h = (canvas.height = Math.round((w * size[1]) / size[0]))
  const g = canvas.getContext('2d')
  g.fillStyle = bg
  g.fillRect(0, 0, w, h)
  g.fillStyle = ink
  if (design === 'screen') {
    const sky = g.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, bg)
    sky.addColorStop(1, '#451483')
    g.fillStyle = sky
    g.fillRect(0, 0, w, h)
    for (let i = 1; i < 62; i++) {
      g.fillStyle = i % 2 ? '#ffffff' : ink
      g.fillRect((i * 113) % w, (i * 229) % h, 3 + (i % 5), 3 + (i % 5))
    }
    g.fillStyle = ink
    g.beginPath()
    g.arc(w / 2, h * 0.46, h * 0.23, 0, Math.PI * 2)
    g.fill()
    for (let i = 0; i < 9; i++) {
      g.fillStyle = bg
      g.fillRect(w * 0.31, h * (0.44 + i * 0.034), w * 0.4, i + 2)
    }
    g.fillStyle = '#0e0730'
    g.fillRect(0, h * 0.65, w, h * 0.35)
    g.lineWidth = 3
    g.strokeStyle = ink
    g.beginPath()
    for (let i = -15; i <= 15; i++) {
      g.moveTo(w / 2 + i * 21, h * 0.65)
      g.lineTo(w / 2 + i * 110, h)
    }
    for (let i = 0; i < 9; i++) {
      g.moveTo(0, h * 0.65 + i * i * 3)
      g.lineTo(w, h * 0.65 + i * i * 3)
    }
    g.stroke()
  }
  g.font = 'bold ' + Math.min(h * 0.68, (w * 1.34) / word.length) + 'px Arial, sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = ink
  g.shadowBlur = 14
  g.shadowColor = ink
  g.fillText(word, w / 2, design === 'screen' ? h * 0.14 : h * 0.53, w * 0.89)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}
function Sign({ spec }) {
  const map = useMemo(() => print(spec), [spec])
  useEffect(() => () => map.dispose(), [map])
  return (
    <mesh matrixAutoUpdate={false} matrix={spec.transform}>
      <planeGeometry args={spec.size} />
      <meshBasicMaterial map={map} toneMapped={false} />
    </mesh>
  )
}
export default function Model({ data }) {
  useEffect(
    () => () => {
      data.solid?.dispose()
      data.lit?.dispose()
      data.shadows?.dispose()
    },
    [data],
  )
  return (
    <>
      {data.solid && (
        <mesh geometry={data.solid}>
          <meshStandardMaterial vertexColors roughness={0.64} />
        </mesh>
      )}
      {data.lit && (
        <mesh geometry={data.lit}>
          <meshBasicMaterial vertexColors toneMapped={false} />
        </mesh>
      )}
      {data.shadows && (
        <mesh geometry={data.shadows}>
          <meshBasicMaterial
            vertexColors
            transparent
            opacity={0.25}
            depthWrite={false}
            polygonOffset
            polygonOffsetFactor={-1}
          />
        </mesh>
      )}
      {data.signs.map((spec, i) => (
        <Sign key={i} spec={spec} />
      ))}
    </>
  )
}
