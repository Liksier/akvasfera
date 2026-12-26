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

  float windowDist(float s, float h){
    vec2 q = vec2(abs(mod(s+1.,28.)-14.)-7.75, 4.35*(.22-h)+1.7);
    return min(max(q.x,q.y),0.) + length(max(q,0.))-1.7;
  }
  vec3 daylight(vec3 base, float sun, float dist){
    float evening = 1.-abs(2.*night-1.);
    float dark = smoothstep(.52,1.,night);
    vec3 tint = mix(vec3(1.,1.,.99), vec3(1.,.79,.71), evening);
    tint = mix(tint,vec3(.25,.46,.65),dark);
    vec3 col = base*tint;
    col += sun*mix(vec3(.06,.04,.0),vec3(.165,.068,.011),evening)*(1.-dark);
    vec3 mist=mix(vec3(.84,.98,1.),vec3(1.,.76,.59),evening);
    mist=mix(mist,vec3(.055,.14,.23),dark);
    return mix(col,mist,smoothstep(10.,58.,dist)*.78);
  }
  float sunlit(float s,float x){
    float v=mod(s-3.3+x*.59,28.);
    return smoothstep(1.3,2.5,v)*(1.-smoothstep(18.,19.,v));
  }

  float caustic(vec2 p,float phase){
    vec3 n=surface(p*.071+vec2(phase*.052,.0));
    vec3 b=surface(p*.128+.034*n.zy+vec2(-.026*phase,.043*phase));
    vec2 q=p*3.7+vec2(.57*phase,-.42*phase)+.65*n.zy+.31*b.zy;
    float v=sin(q.x+sin(q.y*.8))+.73*sin(q.y+.88*cos(q.x*.9))+.51*cos(.9*q.x+q.y*.74+phase);
    return pow(max(0.,1.-abs(v)*1.52),4.)*(.63+.8*n.x);
  }
`
export const shellFragment =
  common +
  /* glsl */ `
  void main(){
    float s=st.x*lengthM;
    vec3 dir=normalize(axis);
    vec3 right=normalize(cross(dir,vec3(0.,1.,0.)));
    vec3 up=normalize(cross(right,dir));
    vec3 r=normalize(radial);
    float h=dot(r,up);
    float x=dot(r,right);
    float edge=windowDist(s,h);
    if(edge<0.)discard;
    float dist=distance(vPos,cameraPosition);
    vec2 p=vec2(s,atan(h,abs(x))*4.35);
    float bright=sunlit(s,x*4.3+h*1.6);
    float pool=1.-smoothstep(-.75,.14,h);
    float arc=pow(1.-abs(x),2.);
    float light=bright*(.64-.24*x+.14*h)+.18+.13*h;
    float n=field(vec2(.045,.19)*p);
    float reflected=caustic(p+vec2(t*.43,0.),t);
    vec3 cool=mix(vec3(.39,.682,.74),vec3(.737,.872,.862),n);
    vec3 white=vec3(.977,.922,.814);
    vec3 color=mix(cool,white,light);
    color=mix(color,vec3(.16,.74,.74)+bright*.17, .89*pool);
    float panel=abs(mod(s+1.7,5.6)-2.8);
    float aa=clamp(fwidth(s),.002,.16);
    color*=1.-.18*(1.-smoothstep(.011,.021+aa,panel));
    color+=.078*exp(-abs(panel-.046)*58.);
    color+=vec3(.28,.234,.196)*reflected*pool*(.6+.71*bright);
    float trim=1.-smoothstep(.0,.075,edge);
    float inset=smoothstep(.04,.075,edge)*(1.-smoothstep(.2,.24,edge));
    color=mix(color,vec3(.04,.47,.47)+.19*light,inset);
    if(gl_FrontFacing)color=mix(color,vec3(.016,.48,.508),.83);
    color+=.14*trim+.08*exp(-abs(edge-.26)*28.);
    color*=1.-.11*exp(-abs(edge-.34)*12.);
    vec3 view=normalize(vPos-cameraPosition);
    vec3 ray=reflect(view,r);
    float gleam=pow(sat(dot(ray,normalize(vec3(-.4,.77,-.41)))),13.);
    color+=vec3(.22,.23,.22)*gleam*(.55+bright*.8);
    float soft=1.-smoothstep(.01,.38,abs(.19-h-.065*sin(.6*s)));
    color+=.085*soft*bright;
    color+=.02*(n-.5)+.015*surface(p*.74).x;
    gl_FragColor=vec4(daylight(color,bright,dist),1.);
  }
`
export const waterFragment =
  common +
  /* glsl */ `
  void main(){
    float s=st.x*lengthM;
    float x=st.y;
    vec2 p=vec2(s,x);
    float edge=smoothstep(2.15,3.79,abs(x));
    vec3 swell=surface(p*vec2(.069,.074)+vec2(-.183*t,.011*t));
    vec3 ripples=surface(p*vec2(.22,.239)+vec2(-.525*t,.019*t)+swell.yz*.029);
    vec3 chop=surface(p*vec2(.52,.46)+ripples.yz*.036+vec2(-.89*t,-.022*t));
    vec3 side=normalize(cross(axis,radial));
    vec2 d=(swell.yz+.5*ripples.yz+.21*chop.yz)*(.161+.18*edge);
    vec3 norm=normalize(radial+axis*d.x+side*(d.y-sign(x)*edge*.47));
    vec3 view=normalize(vPos-cameraPosition);
    vec3 ray=reflect(view,norm);
    float facing=abs(dot(norm,view));
    float dist=distance(vPos,cameraPosition);
    float bright=sunlit(s+.2*swell.x,x);
    float spark=caustic(vec2(s-t*.88,x*1.21)+.18*swell.yz,t);
    float clarity=sat(.57+.85*swell.x+.28*ripples.x+.15*edge);
    vec3 deep=vec3(.005,.35,.49);
    vec3 lagoon=vec3(.032,.746,.749);
    vec3 color=mix(deep,lagoon,clarity)*(.79+.34*bright);
    color+=vec3(.36,.33,.29)*spark*(.55+bright*.47);
    float horizon=.075+.52*pow(1.-facing,2.9);
    vec3 refl=mix(vec3(.36,.82,.85),vec3(1.,.98,.88),sat(.54+1.53*dot(ray,side)+.41*chop.x));
    color=mix(color,refl,horizon);
    float glint=pow(max(0.,dot(ray,normalize(-.35*side+axis+.44*radial))),85.);
    color+=vec3(1.,.99,.83)*glint*bright*.73;
    float flash=pow(max(0.,dot(ray,normalize(.08*side+axis+.33*radial))),460.);
    color+=flash*vec3(.84,.87,.8);
    float wake=smoothstep(2.68,3.86,abs(x)+.51*swell.x+.17*ripples.y);
    float foam=smoothstep(.77,1.26,ripples.x+.73*chop.x+swell.x+.88*edge);
    float foamLine=pow(sat(1.-abs(wake-.68)),5.);
    color=mix(color,vec3(.98,1.,.99),sat(.9*foam+wake*(.74+.39*chop.y)+.15*foamLine));
    gl_FragColor=vec4(daylight(color,bright,dist),1.);
  }
`
