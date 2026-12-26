import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { BackSide } from 'three'

// Intersect the view ray with the ocean, continuing into the sky past the horizon.
const vertex = /* glsl */ `
  varying vec3 direction;
  void main(){
    direction=position;
    gl_Position = projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
  }
`
const fragment = /* glsl */ `
  uniform float night;
  uniform float clock;
  uniform sampler2D noiseMap;
  varying vec3 direction;
  vec3 palette(vec3 day, vec3 evening, vec3 midnight){
    return mix(mix(day,evening,min(1.,2.*night)),midnight,max(0.,2.*night-1.));
  }
  void main(){
    vec3 ray=normalize(direction);
    float dusk=1.-abs(night*2.-1.);
    vec3 sun=normalize(vec3(-.55,.44-.39*dusk,-1.));
    float d=length(sun-ray);
    vec3 horizon=palette(vec3(.78,.95,1.),vec3(1.,.64,.43),vec3(.19,.32,.63));
    vec3 zenith=palette(vec3(.06,.46,.97),vec3(.23,.2,.55),vec3(.009,.018,.105));
    vec3 glow=palette(vec3(1.,.87,.74),vec3(1.,.65,.35),vec3(.29,.54,1.));
    vec3 col;
    if(ray.y>=0.){
      vec2 p=ray.xz/(ray.y+.07)*.08;
      p+=clock*.002;
      float cloud=texture2D(noiseMap,p).r+.21*texture2D(noiseMap,p*3.).r;
      float stars=texture2D(noiseMap,ray.xy*.77).a;
      col=mix(horizon,zenith,1.-exp(-4.*ray.y));
      col=mix(col,mix(vec3(1.),glow,dusk),smoothstep(.59,1.,cloud)*(.73-.68*night));
      col+=pow(stars,64.)*smoothstep(.06,.2,ray.y)*night;
      col+=glow*(.1/(d+.06)+1.-smoothstep(.03,.034,d));
    }else{
      float dist=(-.64-cameraPosition.y)/ray.y;
      vec2 pos=cameraPosition.xz+ray.xz*dist;
      vec2 p=pos*vec2(.018,.034);
      vec2 ripple=texture2D(noiseMap,p*.45+vec2(.003,-.016)*clock).gb-.5;
      vec2 detail=texture2D(noiseMap,p+vec2(.019,.018)*clock+ripple*.018).gb-.5;
      vec2 slope=ripple*.17+detail*.093;
      vec3 normal=normalize(vec3(slope.x,1.,slope.y));
      vec3 refl=reflect(ray,normal);
      float delta=length(refl-sun);
      float glint=pow(max(0.,1.-delta*.42),10.)*.58+1.3*exp(-33.*delta);
      vec3 deep=palette(vec3(.0,.39,.65),vec3(.061,.14,.33),vec3(.004,.048,.16));
      vec3 reef=palette(vec3(.0,.84,.9),vec3(.09,.51,.62),vec3(.0,.44,.66));
      float r=length(pos*vec2(1.,1.09));
      float h=texture2D(noiseMap,pos*.012).r;
      col=mix(deep,reef,exp(-max(0.,r-33.)*.054)*(.52+.62*h));
      col+=vec3(.052,.23,.36)*(ripple.x+detail.x*.52);
      col=mix(col,horizon,.64*pow(1.-abs(refl.y),3.));
      col+=glint*glow+.024*glow/(.04+delta);
      // Amber light on the western side of the island at dusk.
      float sheen = exp(-abs(.35*pos.x-pos.y-48.)*.029);
      col+=dusk*vec3(.94,.37,.19)*sheen*(.56+.31*h+ripple.y*.5+detail.y*.65);
      col=mix(col,horizon+glow*(.1/(d+.06)),smoothstep(170.,900.,dist));
    }
    gl_FragColor=vec4(col,1.);
  }
`

export default function Horizon({ world, noise }) {
  const mesh = useRef()
  const uniforms = useMemo(
    () => ({ night: { value: 1 }, clock: { value: 0 }, noiseMap: { value: noise } }),
    [noise],
  )
  useFrame(({ clock }) => {
    mesh.current.visible = world.progress > 0.27
    const shader = mesh.current.material.uniforms
    shader.night.value = world.night
    shader.clock.value = clock.elapsedTime
  })
  return (
    <mesh ref={mesh} renderOrder={20} frustumCulled={false}>
      <sphereGeometry args={[500, 24, 14]} />
      <shaderMaterial
        side={BackSide}
        vertexShader={vertex}
        fragmentShader={fragment}
        uniforms={uniforms}
        depthWrite={false}
      />
    </mesh>
  )
}
