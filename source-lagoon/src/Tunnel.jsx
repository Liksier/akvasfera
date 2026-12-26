import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { tube, radius, trackLength } from './route'
import Canopy from './Canopy'
import { random } from './noise'
import { surfaceVertex, shellFragment, waterFragment } from './tunnelShaders'

const segments = 620
const up = new THREE.Vector3(0, 1, 0)

function makeSurface(isWater) {
  const steps = isWater ? 44 : 96
  const geometry = isWater
    ? new THREE.PlaneGeometry(1, 1, steps, segments)
    : new THREE.TubeGeometry(tube, segments, radius, steps, false)
  const { position, normal, uv } = geometry.attributes
  const axis = new THREE.BufferAttribute(new Float32Array(position.count * 3), 3)
  const pt = new THREE.Vector3()
  const right = new THREE.Vector3()
  const vertical = new THREE.Vector3()
  for (let i = 0; i <= segments; i++) {
    const u = i / segments
    const center = tube.getPointAt(u)
    const dir = tube.getTangentAt(u)
    right.crossVectors(dir, up).normalize()
    vertical.crossVectors(right, dir).normalize()
    for (let j = 0; j <= steps; j++) {
      const k = i * (steps + 1) + j
      axis.setXYZ(k, dir.x, dir.y, dir.z)
      if (!isWater) continue
      const w = (2 * j) / steps - 1
      const h = -2.95 + 1.1 * w ** 4 + 0.36 * Math.sin(45 * u) * w + 0.06 * Math.sin(340 * u + 5 * w)
      pt.copy(center)
        .addScaledVector(right, w * radius)
        .addScaledVector(vertical, h)
      position.setXYZ(k, pt.x, pt.y, pt.z)
      normal.setXYZ(k, vertical.x, vertical.y, vertical.z)
      uv.setXY(k, u, w * radius)
    }
  }
  geometry.setAttribute('tangentDir', axis)
  return geometry
}

const dropletVertex = /* glsl */ `
  attribute float size;
  uniform float scale;
  varying float opacity;
  varying float diameter;
  void main(){
    vec4 mv=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*mv;
    diameter=clamp(size*scale/max(.1,-mv.z),.8,78.);
    gl_PointSize=diameter;
    opacity=smoothstep(.05,1.7,-mv.z)*(1.-smoothstep(10.,25.,-mv.z));
  }
`
const dropletFragment = /* glsl */ `
  varying float opacity;
  varying float diameter;
  void main(){
    vec2 p=2.*gl_PointCoord-1.;
    float r=length(p);
    if(r>1.) discard;
    float glint=exp(-length(p+vec2(.36,.52))*8.)*2.2;
    float rim=exp(-abs(r-.81)*14.)*(.46+.4*sin(atan(p.y,p.x)*2.));
    float a= .075+rim+glint+.55*exp(-length(p-vec2(.35,.62))*5.);
    a=mix(.85*(1.-r*r),a,smoothstep(3.,8.,diameter));
    gl_FragColor=vec4(vec3(.69,.94,1.)+glint,opacity*a);
  }
`

function Spray({ world }) {
  const material = useRef()
  const { geometry, droplets, uniforms } = useMemo(() => {
    const rand = random(574)
    const geometry = new THREE.BufferGeometry()
    const droplets = Array.from({ length: 1050 }, (_, i) => {
      const spray = i > 42,
        sign = rand() > 0.5 ? 1 : -1
      const x = spray ? (2.6 + 1.3 * rand()) * sign : (rand() - 0.5) * 7.7
      const h = spray ? -2.9 + Math.pow(rand(), 3) * 2.28 + 0.59 * (x / 4) ** 2 : -1.8 + rand() * 5.2
      return {
        x,
        h,
        z: rand() * 26,
        speed: 0.7 + rand() * 1.5,
        size: 0.009 + (spray ? 0.089 : 0.065) * Math.pow(rand(), 4),
      }
    })
    geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(droplets.length * 3), 3),
    )
    geometry.setAttribute(
      'size',
      new THREE.Float32BufferAttribute(
        droplets.map((d) => d.size),
        1,
      ),
    )
    const uniforms = { scale: { value: 500 } }
    return { geometry, droplets, uniforms }
  }, [])
  const samples = useMemo(() => tube.getSpacedPoints(segments), [])
  const center = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ clock, size, gl }) => {
    if (world.progress > 0.35) return
    const time = clock.elapsedTime
    material.current.uniforms.scale.value = size.height * gl.getPixelRatio() * 0.62
    const positions = geometry.attributes.position
    // Reuse the tube's longitudinal samples for the whole spray cloud.
    droplets.forEach(({ x, h, z, speed }, i) => {
      const s = world.distance + 25 - ((z + time * speed) % 26)
      if (s >= trackLength) {
        positions.setXYZ(i, 0, -200, 0)
        return
      }
      const u = (s * segments) / trackLength
      const a = Math.floor(u)
      center.lerpVectors(samples[a], samples[a + 1], u - a)
      const dir = world.tangent
      positions.setXYZ(
        i,
        center.x - x * dir.z,
        center.y + h + 0.14 * Math.sin(time * speed + i),
        center.z + x * dir.x,
      )
    })
    positions.needsUpdate = true
  })
  return (
    <points geometry={geometry} renderOrder={2} frustumCulled={false}>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={dropletVertex}
        fragmentShader={dropletFragment}
        transparent
        depthWrite={false}
        blending={THREE.NormalBlending}
      />
    </points>
  )
}

export default function Tunnel({ world, noise }) {
  const ref = useRef()
  const glassMaterial = useRef(),
    waterMaterial = useRef()
  const shell = useMemo(() => makeSurface(false), [])
  const water = useMemo(() => makeSurface(true), [])
  const uniforms = useMemo(
    () => ({
      t: { value: 0 },
      night: { value: 1 },
      lengthM: { value: trackLength },
      noiseMap: { value: noise },
    }),
    [noise],
  )
  useFrame(({ clock }) => {
    ref.current.visible = world.progress < 0.35
    if (!ref.current.visible) return
    const start = Math.max(0, Math.floor(((world.distance - 5) * segments) / trackLength))
    for (const geometry of [shell, water]) {
      const stride = geometry.index.count / segments
      geometry.setDrawRange(start * stride, Math.ceil((80 * segments) / trackLength) * stride)
    }
    for (const { current } of [glassMaterial, waterMaterial]) {
      current.uniforms.t.value = clock.elapsedTime * 0.52
      current.uniforms.night.value = world.night
    }
  })
  return (
    <group ref={ref}>
      <Canopy world={world} />
      <mesh geometry={shell}>
        <shaderMaterial
          ref={glassMaterial}
          uniforms={uniforms}
          vertexShader={surfaceVertex}
          fragmentShader={shellFragment}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={water}>
        <shaderMaterial
          ref={waterMaterial}
          uniforms={uniforms}
          vertexShader={surfaceVertex}
          fragmentShader={waterFragment}
          side={THREE.DoubleSide}
        />
      </mesh>
      <Spray world={world} />
    </group>
  )
}
