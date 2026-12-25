export const surfaceVertex = /* glsl */ `
  varying vec2 st;
  varying vec3 axis;
  varying vec3 vPos;
  varying vec3 radial;
  attribute vec3 tangentDir;
  void main(){
    vPos=position;
    radial=normal;
    axis=tangentDir;
    st=uv;
    gl_Position = projectionMatrix * viewMatrix * vec4(vPos, 1.);
  }
`

const common = /* glsl */ `
  uniform float t, night, lengthM;
  uniform sampler2D noiseMap;
  varying vec2 st;
  varying vec3 vPos, radial, axis;
  float field(vec2 p){return texture2D(noiseMap,p).r;}
  vec3 surface(vec2 p){return texture2D(noiseMap,p).rgb-.5;}
  float sat(float x){return clamp(x,0.,1.);}

  const vec3 blue=vec3(.005,.8,1.);
  const vec3 purple=vec3(.95,.005,.84);
  vec3 neon(float id){
    return mod(id+2.,3.) < 1. ? purple : blue;
  }

  // Anodised sections and luminous strips, parameterised in metres.
  const float span = 3.85;
  float band(float s){return (s-9.22)/span;}
  vec3 rings(float s, float grime, bool reflection){
    float j = band(s);
    float id=floor(j+.5);
    float d=abs(j-id)*span;
    float thickness=mix(.052,.081,step(.5,mod(id,2.)));
    float w=min(.1,fwidth(s)*.52)+.004;
    vec3 tint = neon(id);
    vec3 glow = tint * (.37*exp(-d*1.95) + 1.19*exp(-d*10.));
    glow += .13 * (neon(id-1.)*exp(-.7*(span+d))+neon(id+1.)*exp(-.7*(span-d)));
    float rim=abs(d-.16);
    float core=1.-smoothstep(thickness-w,thickness+w,d);
    glow *= grime;
    glow *= 1.-.74*(1.-smoothstep(.022,.043,rim));
    glow += tint*.4*exp(-abs(d-.206)*110.);
    glow += (tint+.72)*core;
    return glow * (reflection ? 1. : mix(.67,1.22,night));
  }
  vec3 haze(vec3 color,float dist){
    vec3 mist=mix(vec3(.47,.83,1.),vec3(.0,.54,.87),night);
    return mix(color,mist,smoothstep(15.,49.,dist)*.86);
  }
`

export const shellFragment =
  common +
  /* glsl */ `
  void main(){
    float s=st.x*lengthM;
    float a=st.y;
    float dist=distance(vPos,cameraPosition);
    vec2 p=vec2(s,a);
    vec3 n=surface(p*vec2(.041,5.)+vec2(.085*t,0.));
    vec3 q=surface(p*vec2(.15,12.)+.039*n.yz+vec2(.19*t,.0));
    float f=field(p*vec2(.015,8.)+n.xy*.06);
    float scratches=field(p*vec2(.04,82.)+vec2(.04*t,0.));
    float water=1.-smoothstep(.0,.07,abs(q.x+n.x*.55));
    float wetness=(1.-smoothstep(-.89,.8,radial.y));
    float shine=pow(sat(f+.22*n.x+.17*scratches+.14*q.x),4.);
    float j=band(s);
    float id=floor(j+.5);
    vec3 tint=neon(id);
    vec3 color = mix(vec3(.011,.061,.16),vec3(.015,.25,.54),f);
    color *= .55+(.63*n.x+q.x*.3)+.7*scratches;
    color += (.55*tint+.45*blue) * (shine*1.32+water*.14*wetness+q.y*.23*wetness);
    color += vec3(.15,.42,.56)*pow(sat(f+.75*scratches-.28),5.);
    
    float panel=abs(fract(st.y*16.)-.5);
    color *= .64+.36*smoothstep(.002,.015,panel);
    color += blue*exp(-abs(panel-.024)*160.)*.22;

    // Longitudinal LED rails, with gaps at the tube joints.
    float rail=abs(fract(st.y*6.+.2)-.5)*4.55;
    color *= .35+.65*smoothstep(.065,.12,rail);
    float strip=(1.4*exp(-rail*72.)+.33*exp(-rail*6.))*smoothstep(.055,.15,abs(j-id));
    color += vec3(.18,.82,1.)*strip;
    float smudge=(1.+.82*n.x+.4*q.x+.36*q.z);
    color *= vec3(.42,.33,.46);
    float sunset=1.-abs(night*2.-1.);
    color += vec3(.1,.49,.59)*(1.-night)*(.9+.5*n.x);
    color += sunset*vec3(.44,.125,.11)*(.9+n.x);
    color += rings(s+.014*n.x,smudge,false);
    color += tint*max(0.,q.z)*.25;
    color += .11*blue*pow(sat(.6-radial.y),5.);
    color=haze(color,dist);
    gl_FragColor=vec4(color,min(1.,.925+.045*night+color.r*.15));
  }
`

export const waterFragment =
  common +
  /* glsl */ `
  void main(){
    float s=st.x*lengthM;
    float x=st.y;
    float edge=pow(abs(x)/4.35,4.);
    vec2 p=vec2(s,x);
    vec3 swell=surface(p*vec2(.089,.056)+vec2(.16*t,.014*t));
    vec3 ripples=surface(p*vec2(.18,.157)+vec2(.31*t,.038*t)+.043*swell.xy);
    vec3 chop=surface(p*vec2(.58,.29)+.042*ripples.yz+vec2(.69*t,0.));
    vec2 slope=(swell.yz+.29*ripples.yz+.09*chop.yz)*(.086+.18*edge);
    vec3 side=normalize(cross(axis,radial));
    vec3 normal=normalize(radial+axis*slope.x+side*slope.y);
    vec3 view=normalize(vPos-cameraPosition);
    vec3 ray=reflect(view,normal);
    float facing=abs(dot(normal,view));
    float d=dot(ray,axis);
    float proj=clamp(d*5.95/sqrt(max(.004,1.-d*d)),0.,35.);
    float dist=distance(vPos,cameraPosition);
    vec3 glow=rings(s+proj,.85,true);
    vec3 tint=neon(floor(band(s+proj)+.5));
    vec3 base=mix(vec3(.003,.078,.19),vec3(.0,.52,.76),sat(.28+swell.x+chop.y*.27));
    base+=tint*pow(sat(.62+swell.y+chop.x),4.)*.6;
    vec3 color=base*.65+(glow+tint*.12)*(.33+.53*pow(1.-facing,2.));
    float foam=smoothstep(.58,.9,ripples.x+chop.x*.66+swell.x+edge*.9);
    float wake=smoothstep(2.6,3.71,abs(x)+.43*swell.x);
    color+=vec3(.59,.87,.97)*(foam+wake*(.54+chop.y*.6+swell.y*.4));
    color+=vec3(.13,.48,.78)*wake*(.56+ripples.y*.52);
    color+=pow(sat(1.-abs(ray.y-.48)),26.)*vec3(.42,.81,1.)*.22;
    gl_FragColor=vec4(haze(color,dist),1.);
  }
`
