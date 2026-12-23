// Palette values are authored in display space. Every pass, including the mirror,
// uses the same transfer curve; apply the print grade only on the final image.
const shared=`
uniform float tick, wind, day, warmth, haze, exposure, mirrored, shadowStrength;
uniform vec3 keyDir, sunDir, keyColor, zenith, horizon, ambient, lamp;
uniform sampler2D field, noiseTex, shadowTex;
uniform mat4 lightVP;
float sat(float v){return clamp(v,0.,1.);}
float noise2(vec2 p){return texture2D(noiseTex,p).r;}
vec3 air(vec3 p,vec3 rgb){
  vec3 ray=p-cameraPosition;
  float d=length(ray);
  float amount=1.-exp(-max(0.,d-8.)*haze*.013*(1.27-.67*smoothstep(0.,17.,p.y)));
  float sun=pow(max(dot(normalize(ray),sunDir),0.),6.);
  vec3 mist=mix(horizon,zenith,.36+smoothstep(0.,35.,p.y)*.23)+keyColor*sun*.13;
  return mix(rgb,mist,amount);
}
vec3 finish(vec3 c){
  if(mirrored>.5)return c;
  c=(c-.38)*1.043+.38;
  return max(c,vec3(0.))*exposure;
}
float visibility(vec3 p,float bias){
  vec3 t=(lightVP*vec4(p,1.)).xyz*.5+.5;
  if(any(greaterThan(abs(t.xy-.5),vec2(.498))))return 1.;
  float v=0.;
  for(int i=0;i<4;i++){
    vec2 o=vec2(i<2?-.57:.57,(i==0||i==2)?-.57:.57);
    v+=step(t.z-bias,textureLod(shadowTex,t.xy+o/1536.,0.).r);
  }
  return mix(1.,v*.25,shadowStrength);
}
vec3 lantern(vec3 p){
  vec3 v=p-lamp;
  return vec3(1.,.51,.12)*(.075+.925*(1.-day))/(.48+3.4*dot(v,v));
}
`
const sway=`
uniform float tick,wind;
attribute vec2 params;
vec3 bend(vec3 p){
  float t=tick*(1.35+.39*wind);
  float pulse=sin(p.x*1.75+p.z*.84-t)+.44*sin(p.z*3.13+p.x*2.31-t*1.74);
  float f=params.x*wind;
  return p+vec3(.53+.6*pulse,-.09*abs(pulse),.21*sin(p.x*2.9-t))*f;
}
`
export const shadowVert=sway+`
void main(){gl_Position=projectionMatrix*viewMatrix*vec4(bend(position),1.);}`
export const solidVert=sway+`
attribute vec3 tint;
varying vec3 vPos,vN,vTint;
varying float kind;
void main(){
  vPos=bend(position);vN=normal;vTint=tint;kind=params.y;
  gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
}`
export const solidFrag=shared+`
uniform sampler2D grassTex,stoneTex;
varying vec3 vPos,vN,vTint;
varying float kind;
void main(){
  if(mirrored>.5 && vPos.y<0.)discard;
  vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);
  vec3 alb=vTint;
  vec3 info=texture2D(field,vPos.xz/16.+.5).rgb;
  float delta=vPos.y-(info.r-.5)/.22;
  float occlusion=kind<.5?1.:mix(info.g,1.,smoothstep(.02,.81,delta));
  float bias=.00062+.0023*(1.-abs(dot(n,keyDir)));
  float vis=visibility(vPos,bias);
  float wrap=0., back=0.;
  if(kind>.5 && kind<1.5){
    vec3 tex=texture2D(grassTex,vPos.xz*.43).rgb;
    alb*=.79+.49*tex.g;
    n=normalize(n+vec3(0.,.5,0.));
  }else if(kind>1.5 && kind<2.5){
    vec3 pat=texture2D(stoneTex,(vPos.xz+vPos.y*vec2(.27,.73))*.6).rgb;
    alb*=.72+.54*pat.g;
    alb=mix(alb,vec3(.54,.61,.21),.52*smoothstep(.76,.95,n.y)*smoothstep(.21,.52,vPos.y));
  }else if(kind>2.5 && kind<4.5){
    float blade=step(3.5,kind);
    n=normalize(mix(n,vec3(0.,1.,0.),mix(.39,.82,blade)));
    alb*=mix(1.13,1.,blade);
    wrap=.24;back=pow(max(0.,dot(normalize(vPos-cameraPosition),keyDir)),3.)*.39;
    occlusion=mix(occlusion,1.,.52*blade);
  }
  float lambert=sat((dot(n,keyDir)+wrap)/(1.+wrap));
  vec3 sky=ambient*(.79+.21*n.y)+vec3(.064,.042,.021)*(1.-n.y)*day;
  vec3 direct=keyColor*(lambert*.91+back)*vis;
  vec3 rgb=alb*(sky+direct+lantern(vPos))*occlusion;
  rgb+=vec3(.034,.053,.098)*(1.-lambert*vis)*(.56+.44*day);
  rgb*=.72+.28*smoothstep(.0,.124,vPos.y);
  if(kind>4.5)rgb=vec3(1.3,1.,.48);
  gl_FragColor=vec4(finish(air(vPos,rgb)),1.);
}`
export const farVert=`
attribute vec3 tint;
varying vec3 vPos,vN,vTint;
void main(){vPos=position;vN=normal;vTint=tint;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
export const farFrag=shared+`
varying vec3 vPos,vN,vTint;
void main(){
  if(mirrored>.5&&vPos.y<0.)discard;
  vec3 n=normalize(vN); if(n.y<0.)n=-n;
  vec3 c=vTint*(ambient+keyColor*(.09+.58*max(0.,dot(n,keyDir))));
  float mist=exp(-.34*max(0.,vPos.y))*haze;
  c+=mix(horizon,zenith,.26)*mist*.13;
  gl_FragColor=vec4(finish(air(vPos,c)),1.);
}`
export const skyVert=`
varying vec3 ray;
void main(){
  ray=position;
  gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
}`
export const skyFrag=shared+`
uniform float clouds;
varying vec3 ray;
void main(){
  vec3 r=normalize(ray);
  float y=max(0.,r.y);
  vec3 col=mix(horizon,zenith,1.-exp(-y*3.7));
  float a=length(r-sunDir),b=length(r-keyDir);
  float glow=exp(-a*3.8);
  col+=vec3(1.,.59,.2)*glow*(.27+.46*warmth)*day;
  col+=vec3(1.,.78,.42)*(.54*exp(-a*16.)+1.-smoothstep(.036,.038,a));
  if(day<.99){
    vec2 p=r.xz/(.32+y)*1.75;
    vec3 k=textureLod(noiseTex,(floor(p*256.)+.5)/256.,0.).rgb;
    float star=step(.972,k.b)*(1.-smoothstep(.015,.23,length(fract(p*256.)-.5)));
    col+=(1.-day)*(.45+.55*sin(6.*k.r+tick*1.5))*star*smoothstep(.01,.23,y);
    col+=vec3(.63,.83,1.)*(1.-smoothstep(-.24,0.,sunDir.y))*(.23*exp(-b*8.)+1.-smoothstep(.029,.031,b));
  }
  if(r.y>.002 && clouds>.001){
    vec2 uv=r.xz/(y+.11)*vec2(.125,.19)+cameraPosition.xz*.0012;
    uv.x-=tick*(.002+.0035*wind);
    vec3 f=texture2D(noiseTex,uv).rgb;
    float n=f.r*.64+f.g*.23+noise2(uv*4.1+tick*.0009)*.13;
    float edge=.731-clouds*.285;
    float alpha=smoothstep(edge-.032,edge+.026,n)*smoothstep(.012,.137,y);
    float shade=smoothstep(edge+.025,edge+.215,n-.11*y);
    vec3 lit=mix(vec3(.27,.33,.5),vec3(1.,.997,.941),day);
    lit=mix(lit,vec3(1.,.65,.39),warmth*.61);
    vec3 shadeCol=mix(horizon,zenith,.27)*.94+vec3(.11,.065,.065)*day;
    col=mix(col,mix(lit,shadeCol,shade)+vec3(1.,.61,.25)*glow*.72,alpha*(.51+.45*day));
    float wisps=smoothstep(.525,.685,noise2(uv*vec2(.55,2.9)+.27));
    col=mix(col,lit,.18*wisps*clouds*smoothstep(.0,.2,y));
  }
  gl_FragColor=vec4(finish(col),1.);
}`
export const waterVert=`
uniform float tick,wind,waves;
varying vec3 vPos;
void main(){
  vec3 p=position;
  float t=tick*(.74+wind*.26);
  p.y=waves*(.011+.006*wind)*(sin(p.x*2.+p.z*1.8+t*1.32)+.44*sin(p.z*3.77-1.27*t));
  vPos=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
export const waterFrag=shared+`
uniform mat4 mirrorVP;
uniform sampler2D reflection;
uniform float waves,reflectivity;
varying vec3 vPos;
void main(){
  vec3 view=normalize(cameraPosition-vPos);
  vec2 p=vPos.xz;
  float dist=distance(vPos,cameraPosition),t=tick*(.58+.42*wind);
  float fade=1.-smoothstep(14.,66.,dist);
  vec2 q=p*vec2(.039,.117);
  vec2 ripple=texture2D(noiseTex,q+vec2(t*.017,-t*.031)).rg-.5;
  vec2 ripple2=texture2D(noiseTex,q*vec2(2.47,2.18)+vec2(-t*.034,t*.054)+ripple*.095).gr-.5;
  float crest=sin(10.*p.y+1.4*p.x+t*2.3+ripple.x*6.);
  vec2 slope=(ripple*.69+ripple2*.38+vec2(.008,.065)*crest)*(.57+wind*.34)*waves*(.19+.81*fade);
  vec3 n=normalize(vec3(slope.x*.58,1.,slope.y*.8));
  vec3 f=texture2D(field,(p+slope*.24)/16.+.5).rgb;
  float bottom=(.5-f.r)/.22;
  float depth=max(0.,bottom+vPos.y)+max(0.,length(p)-6.)*.22;
  float column=depth/(.28+view.y*.72);
  vec3 bed=mix(vec3(.79,.716,.427),vec3(.064,.749,.667),smoothstep(0.,.74,column));
  vec3 lake=mix(bed,vec3(.025,.299,.411),1.-exp(-.52*column));
  float vis=visibility(vPos,.0008);
  float light=max(keyDir.y,0.);
  float caustic=1.-smoothstep(.004,.057,abs(ripple.x+ripple2.y*.46));
  lake+=caustic*.106*exp(-1.3*depth)*waves;
  lake*=ambient+keyColor*vis*(.26+.55*light);
  lake*=.56+.44*f.g;
  vec4 proj=mirrorVP*vec4(p.x,0.,p.y,1.);
  vec2 uv=proj.xy/proj.w*.5+.5;
  vec2 displaced=uv+slope*vec2(.074,.145)*(.45+.55*smoothstep(.01,.72,depth));
  vec3 reflected=texture2D(reflection,clamp(displaced,.002,.998)).rgb;
  float fresnel=pow(1.-sat(dot(view,n)),3.);
  float gloss=sat((.215+.65*fresnel+.15*smoothstep(.2,2.5,depth))*reflectivity);
  vec3 rgb=mix(lake,reflected,gloss);
  float line=bottom+vPos.y+ripple.r*.151;
  float wash=sin(line*46.-t*1.83+ripple2.x*3.);
  float foam=(1.-smoothstep(.018,.083,abs(line-.033)))+smoothstep(.73,.99,wash)*.62*(1.-smoothstep(.11,.31,depth));
  foam+=smoothstep(.46,.72,f.b)*(1.-smoothstep(.73,.9,f.b))*smoothstep(-.05,.17,ripple2.y+ripple.x)*.78;
  rgb=mix(rgb,vec3(.91,1.,.936)*(ambient+keyColor*vis*.56),sat(foam)*.84);
  float sheen=dot(reflect(-view,n),keyDir);
  float spec=pow(max(sheen,0.),164.);
  float fleck=smoothstep(.225,.28,ripple2.y*.63+ripple.x*.42+crest*.079)*fade*smoothstep(.32,.85,crest);
  rgb+=keyColor*vis*(spec*1.42+smoothstep(.991,.998,sheen)*.85+fleck*.8*waves);
  rgb+=lantern(vPos)*(.8+ripple.x);
  gl_FragColor=vec4(finish(air(vPos,rgb)),1.);
}`
