import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'

const vertex = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vTint;

  void main() {
    vPos = (modelMatrix * vec4(position, 1.)).xyz;
    vTint = color;
    gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.);
  }
`

const fragment = /* glsl */ `
  varying vec3 vPos;
  varying vec3 vTint;
  uniform float uTime;
  uniform float uNight;

  vec2 ripple(vec2 p, float t){
    return vec2(sin(p.y*3.5+t*1.8+sin(p.x*2.7-t*.7)),
                sin(p.x*4.1-t+sin(p.y*3.2+t)));
  }

  void main(){
    vec2 p = vPos.xz;
    float t = uTime;
    vec2 d = ripple(p,t) + .55*ripple(p*3.1+.3,t*2.);
    vec2 q = 5.*p + d*.61;
    float caustic = max(0., 1.-abs(sin(q.x)+cos(q.y)+sin(q.x*.62+q.y)*.75));
    vec3 tint = mix(vTint, vTint*vec3(.25,.51,1.2), uNight);
    vec3 col = tint * (.8+.09*d.x+.08*d.y+.16*sin(.4*p.x+p.y*.22));
    col += vec3(.22,.45,.55) * pow(caustic, 6.) * (.38+.14*d.y);
    vec3 eye = normalize(cameraPosition-vPos);
    vec3 normal = normalize(vec3(d.x*.16,1.,d.y*.19));
    float spec = max(0., dot(reflect(normalize(vec3(.75,-1.,.5)), normal), eye));
    col += vec3(1.,1.,.84) * pow(spec, 275.) * (1.-.75*uNight);
    // Arc-shaped wave crests spread from the central stage.
    if (abs(p.x)<10. && p.y>-3. && p.y<23.5){
      float age = length(p-vec2(0.,-8.))-.13*d.x;
      float foam = pow(max(0.,cos(age*1.64-2.2*t)),24.);
      col += vec3(.9,.95,1.)*foam*(.61+.3*d.y)*(1.-smoothstep(11.,32.,age));
    }
    gl_FragColor = vec4(col,.954+spec*.034);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export default function PoolWater({ world, geometry }) {
  const material = useRef()
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uNight: { value: 0 } }), [])
  useFrame(({ clock }) => {
    material.current.uniforms.uTime.value = clock.elapsedTime
    material.current.uniforms.uNight.value = world.night
  })
  return (
    <mesh geometry={geometry}>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexColors
        transparent
        vertexShader={vertex}
        fragmentShader={fragment}
      />
    </mesh>
  )
}
