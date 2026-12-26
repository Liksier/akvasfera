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
      const h =
        -2.95 + 1.1 * w ** 4 + 0.36 * Math.sin(45 * u) * w + 0.06 * Math.sin(340 * u + 5 * w)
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
  attribute float speed;
  uniform float scale, offset, seconds, remaining;
  uniform vec3 path[28], heading;
  varying float opacity;
  varying float diameter;
  void main(){
    // All drops share a short moving section of the tube's centre line.
    float z=25.-mod(position.z+seconds*speed,26.);
    float index=z+1.+offset;
    int i=int(index);
    vec3 center=mix(path[i],path[i+1],fract(index));
    vec3 pos=center+vec3(-position.x*heading.z,position.y+.14*sin(seconds*speed+size*400.),position.x*heading.x);
    vec4 mv=modelViewMatrix*vec4(pos,1.);
    gl_Position=projectionMatrix*mv;
    diameter=clamp(size*scale/max(.1,-mv.z),.8,78.);
    gl_PointSize=diameter;
    opacity=step(z,remaining)*smoothstep(.05,1.7,-mv.z)*(1.-smoothstep(10.,25.,-mv.z));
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
  const { geometry, uniforms } = useMemo(() => {
    const rand = random(574)
    const geometry = new THREE.BufferGeometry()
    const droplets = Array.from({ length: 1050 }, (_, i) => {
      const spray = i > 42,
        sign = rand() > 0.5 ? 1 : -1
      const x = spray ? (2.6 + 1.3 * rand()) * sign : (rand() - 0.5) * 7.7
      const h = spray
        ? -2.9 + Math.pow(rand(), 3) * 2.28 + 0.59 * (x / 4) ** 2
        : -1.8 + rand() * 5.2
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
      new THREE.Float32BufferAttribute(
        droplets.flatMap(({ x, h, z }) => [x, h, z]),
        3,
      ),
    )
    geometry.setAttribute(
      'speed',
      new THREE.Float32BufferAttribute(
        droplets.map((d) => d.speed),
        1,
      ),
    )
    geometry.setAttribute(
      'size',
      new THREE.Float32BufferAttribute(
        droplets.map((d) => d.size),
        1,
      ),
    )
    const uniforms = {
      scale: { value: 500 },
      seconds: { value: 0 },
      offset: { value: 0 },
      remaining: { value: trackLength },
      heading: { value: new THREE.Vector3() },
      path: { value: new Float32Array(28 * 3) },
    }
    return { geometry, uniforms }
  }, [world])
  const samples = useMemo(() => {
    const points = new Float32Array((Math.ceil(trackLength) + 28) * 3)
    for (let i = 0; i < points.length / 3; i++)
      tube.getPointAt(Math.min(1, i / trackLength)).toArray(points, i * 3)
    return points
  }, [])
  const previous = useRef(-1)
  useFrame(({ clock, size, gl }) => {
    if (world.progress >= 0.35) return
    const u = material.current.uniforms
    u.scale.value = size.height * gl.getPixelRatio() * 0.62
    u.seconds.value = clock.elapsedTime
    u.heading.value.copy(world.tangent)
    u.remaining.value = trackLength - world.distance
    const start = Math.floor(world.distance) - 1
    u.offset.value = world.distance - (start + 1)
    if (previous.current !== start) {
      u.path.value.set(samples.subarray(start * 3, (start + 28) * 3))
      previous.current = start
    }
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
      <mesh geometry={shell} renderOrder={-2}>
        <shaderMaterial
          ref={glassMaterial}
          uniforms={uniforms}
          vertexShader={surfaceVertex}
          fragmentShader={shellFragment}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh geometry={water} renderOrder={-3}>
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
