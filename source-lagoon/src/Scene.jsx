import { cabins } from './places'
import { Canvas, useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import { useMemo, useRef } from 'react'
import { Color } from 'three'
import CameraRig from './CameraRig'
import Tunnel from './Tunnel'
import Horizon from './Horizon'
import Park from './Park'
import { Hotspots } from './OverlayUI'
import { makeNoise } from './noise'

const lightColors = [
  ['#eefaff', '#ffd0b3', '#b2d7ff'],
  ['#fff9eb', '#ffaf75', '#83aeff'],
  ['#dffaff', '#ffa899', '#39488d'],
].map((row) => row.map((c) => new Color(c)))

function lighting(ref, channel, n) {
  const [day, sunset, night] = lightColors[channel]
  ref.current.color
    .copy(day)
    .lerp(sunset, Math.min(1, 2 * n))
    .lerp(night, Math.max(0, 2 * n - 1))
}

function Resort({ world, noise, view }) {
  const park = useRef(),
    ambient = useRef(),
    sun = useRef(),
    fog = useRef()
  useFrame(({ scene }) => {
    park.current.visible = world.progress > 0.27
    const n = world.night
    ambient.current.intensity = 1.35 - 0.8 * n
    sun.current.intensity = 2.3 - 1.95 * n
    scene.environmentIntensity = 0.55 - 0.21 * n
    lighting(ambient, 0, n)
    lighting(sun, 1, n)
    lighting(fog, 2, n)
    fog.current.far = 310 - 85 * n
  })
  return (
    <>
      <fog attach="fog" ref={fog} args={['#aaefff', 83, 300]} />
      <ambientLight ref={ambient} />
      <directionalLight ref={sun} position={[-60, 80, -40]} />
      {/* Local studio preset. All reflections are generated on the GPU. */}
      <Environment resolution={64} frames={1}>
        <color attach="background" args={['#9abce7']} />
        <Lightformer intensity={5} position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[10, 8, 1]} />
        <Lightformer intensity={3} position={[3, 2, 5]} scale={[6, 4, 1]} color="#ddffff" />
      </Environment>
      {view?.zone === 2 && view.place !== null && <CabinLight index={view.place} />}
      <Horizon world={world} noise={noise} />
      <group ref={park}>
        <Park world={world} view={view} />
      </group>
    </>
  )
}

export default function Scene({ world, hotspots, view, visit }) {
  const noise = useMemo(makeNoise, [])
  const portal = useRef()
  return (
    <>
      <div ref={portal} className="marker-layer" />
      <Canvas
        onCreated={() => {
          // Keep the video link usable even if WebGL cannot start.
          requestAnimationFrame(() => requestAnimationFrame(() => document.getElementById('start')?.remove()))
        }}
        dpr={[1, 2]}
        camera={{ fov: 76, near: 0.06, far: 750 }}
        gl={{ antialias: true, alpha: false }}
      >
        <color attach="background" args={['#020917']} />
        <CameraRig world={world} visit={visit} />
        <Resort world={world} noise={noise} view={view} />
        <Tunnel world={world} noise={noise} />
        <Hotspots portal={portal} visible={hotspots} select={visit} view={view} />
      </Canvas>
    </>
  )
}

function CabinLight({ index }) {
  const { x, z } = cabins[index]
  return <pointLight color="#ffe9c0" distance={5} intensity={6.5} position={[x, 2.36, z + 0.1]} />
}
