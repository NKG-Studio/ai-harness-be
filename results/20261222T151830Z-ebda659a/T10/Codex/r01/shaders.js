const shared=`
uniform float clock,wind,day,dusk,haze,waves,reflectivity,lightPower;
uniform vec3 sun,key,zenith,horizon,fogColor,lightColor;
uniform vec3 lamps[4];
uniform mat4 shadowVP,mirrorVP;
uniform sampler2D shadowMap;
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
}
float shadow(vec3 p){
 vec3 q=(shadowVP*vec4(p,1.)).xyz*.5+.5;
 if(any(greaterThan(abs(q-.5),vec3(.497))))return 1.;
 float s=0.;
 for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
  float z=textureLod(shadowMap,q.xy+vec2(float(x),float(y))*.00052,0.).r;
  s+=smoothstep(-.00035,.00035,z-q.z+.00059);
 }
 return mix(s/9.,1.,smoothstep(.415,.497,max(abs(q.x-.5),abs(q.y-.5))));
}
vec3 mist(vec3 c,vec3 p){
 vec3 delta=p-cameraPosition;
 float d=max(length(delta)-9.,0.);
 float f=1.-exp(-haze*d*.016*(1.36-.76*smoothstep(0.,21.,p.y)));
 float glow=pow(max(0.,dot(normalize(delta),sun)),6.);
 return mix(c,mix(fogColor,horizon,.25+glow*.72),f);
}
vec3 air(vec3 d){
 float h=max(d.y,0.);
 vec3 col=mix(horizon,zenith,1.-exp(-h*4.7));
 float s=length(d-sun),m=length(d+sun);
 col+=vec3(1.,.64,.28)*(.42*exp(-s*5.)+.42*exp(-s*21.))*(.65+dusk);
 col+=vec3(1.,.86,.57)*1.5*(1.-smoothstep(.041,.043,s));
 col+=vec3(.37,.66,.92)*(.36*exp(-m*8.)+1.4*(1.-smoothstep(.032,.033,m)));
 return col;
}
`
export const solidVS=shared+`
attribute vec3 albedo;
attribute vec2 data;
varying vec3 C,N,P;
varying float K;
void main(){
 C=albedo;N=normal;P=position;K=data.y;
 if(K>3.5){
  float a=clock*(.002+.0015*wind);
  mat2 rot=mat2(cos(a),sin(a),-sin(a),cos(a));
  P.xz=rot*P.xz;N.xz=rot*N.xz;
 }else if(data.x>0.){
  float t=clock*(1.55+.51*wind);
  float f=sin(dot(P.xz,vec2(1.84,.95))-t)+.41*sin(P.x*4.7+P.y*2.6-2.21*t);
  P+=vec3(.48+f,.16*f,.38*cos(t+P.z))*data.x*.069*wind;
 }
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
export const solidFS=shared+`
varying vec3 C,N,P;
varying float K;
uniform float mirrorPass;
void main(){
 if(mirrorPass>.5&&P.y<-.014)discard;
 vec3 n=normalize(N);
 if(!gl_FrontFacing)n=-n;
 float ndl=dot(n,key);
 float diff=max(0.,ndl);
 vec3 col;
 if(K>3.5){
  float shade=.43+.32*ndl+.25*n.y;
  col=mix(mix(vec3(.09,.11,.24),vec3(.6,.73,.87),day),mix(vec3(.26,.36,.53),vec3(1.16,1.11,1.),day),shade);
  col=mix(col,vec3(1.,.48,.38)+shade*vec3(.12,.36,.18),dusk*.77);
  col*=C.r+.08;
  col=mix(col,horizon,.16);
 }else{
  bool leaf=K>.5&&K<1.5;
  if(leaf)diff=.31+.56*max(ndl,-.46*ndl)+.13*n.y;
  float vis=K>2.5?1.:shadow(P+n*.007);
  vec3 amb=mix(vec3(.088,.151,.31),vec3(.48,.54,.66),day)*(.86+.2*n.y);
  col=C*(amb+lightColor*(diff*(leaf?.28+.72*vis:vis)*lightPower));
  col+=vec3(.009,.023,.055)*(1.-vis*diff);
  if(K>1.5&&K<2.5)col=mix(vec3(1.9,1.01,.29),vec3(1.32,.81,.38),day);
  if(K<2.5){
   float lamp=0.;
   for(int i=0;i<4;i++){
    vec3 v=P-lamps[i];
    lamp+=max(0.,1./(.18+dot(v,v)*5.)-.12);
   }
   col+=vec3(.62,.237,.04)*lamp*(C+.23)*(1.-day);
  }
  if(K>2.5)col=mix(col,col*.71,.75*day);
  col=mist(col,P);
 }
 gl_FragColor=vec4(col,1.);
}`
export const skyVS=`
varying vec3 D;
void main(){
 vec4 v=inverse(projectionMatrix)*vec4(position.xy,1.,1.);
 D=mat3(inverse(viewMatrix))*v.xyz;
 gl_Position=vec4(position.xy,1.,1.);
}`
export const skyFS=shared+`
varying vec3 D;
void main(){
 vec3 d=normalize(D),col=air(d);
 if(day<.65&&d.y>0.){
  vec2 u=d.xz/(.48+d.y)*126.;
  float a=hash(floor(u));
  float star=(1.-smoothstep(.025,.15,length(fract(u)-.5)))*step(.954,a);
  col+=star*(.72+.26*sin(clock*2.+a*486.))*(1.-smoothstep(.0,.65,day))*smoothstep(0.,.18,d.y);
 }
 gl_FragColor=vec4(col,1.);
}`
export const waterVS=shared+`
varying vec3 P;
void main(){
 P=position;
 float h=(sin(P.x*2.2+P.z*1.8+clock*1.67)+sin(4.1*P.z-P.x+clock*2.2)*.46);
 P.y+=.012*waves*(.18+wind)*h*(1.-smoothstep(8.,20.,length(P.xz)));
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
export const waterFS=shared+`
varying vec3 P;
uniform sampler2D bathymetry,mirrorTex;
float field(vec2 p){
 float t=clock*(.28+.36*wind);
 return noise(p*vec2(2.6,6.7)+vec2(t,-t))+.52*noise(p*vec2(6.,13.)+vec2(-t,t*1.56))+.69*noise(p*vec2(1.1,2.7)+vec2(-t*.54,t*.61));
}
void main(){
 vec3 eye=cameraPosition-P,V=normalize(eye);
 float dist=length(eye),strength=waves*(.14+.86*wind);
 vec2 p=P.xz;
 float a=field(p),b=field(p+vec2(37.91,5.2));
 vec2 delta=vec2(a-1.105,b-1.105)*strength;
 vec3 normal=normalize(vec3(delta.x*.146,1.,delta.y*.225));
 float depth=max(.0,P.y+2.-texture2D(bathymetry,(p+delta*.063)/16.+.5).r*3.)+smoothstep(6.,9.,length(p));
 vec4 m=mirrorVP*vec4(P,1.);
 vec2 uv=m.xy/m.w*.5+.5;
 uv+=delta*vec2(.017,.041)*min(1.,15./dist)*smoothstep(.0,.32,depth);
 vec3 reflected=texture2D(mirrorTex,clamp(uv,.001,.999)).rgb;
 float facing=clamp(dot(normal,V),0.,1.);
 float fres=.19+.76*pow(1.-facing,3.);
 float vis=shadow(P),shade=.54+.46*vis;
 vec3 bed=mix(vec3(.89,.815,.56),vec3(.13,.82,.747),smoothstep(0.,.46,depth));
 bed=mix(bed,vec3(.012,.272,.447),smoothstep(.32,1.72,depth));
 float filament=abs(noise(p*6.+delta*.45+clock*.24)-.5);
 bed+=vec3(.22,.24,.16)*(1.-smoothstep(.0,.057,filament))*exp(-depth*2.);
 bed*=mix(vec3(.075,.17,.32),vec3(1.),day)*shade;
 vec3 col=mix(bed,reflected,clamp(fres*reflectivity,.0,.98));
 float crest=depth+.034*delta.x+.014*sin(4.*p.y+clock*2.);
 float foam=1.-smoothstep(.009,.037,abs(crest-.042));
 foam+=.74*(1.-smoothstep(.003,.015,abs(crest-.136-.028*sin(clock*2.+p.x))))*smoothstep(.81,1.32,b);
 float glint=dot(reflect(-V,normal),key);
 col+=lightColor*vis*(pow(max(0.,glint),380.)*2.7+pow(max(glint,0.),32.)*.22);
 float fleck=smoothstep(1.66,1.83,a)*smoothstep(.5,1.,b)*min(strength,1.);
 col+=mix(vec3(.11,.23,.38),vec3(.84,.98,1.),day)*shade*(foam*.75+fleck*.72)*(1.-smoothstep(13.,39.,dist));
 gl_FragColor=vec4(mist(col,P),1.);
}`
export const particleVS=shared+`
varying float alpha;
void main(){
 vec3 p=position;
 p.y=mod(p.y-clock*(.21+.045*wind),5.);
 p.x+=wind*sin(.65*clock+p.z)*.63;
 p.z+=cos(clock+p.x)*.29;
 vec4 v=viewMatrix*vec4(p,1.);
 alpha=(.6+.4*sin(clock*2.+position.x*32.))*smoothstep(.05,.53,p.y)*(1.-smoothstep(3.5,5.,p.y));
 gl_PointSize=clamp((110.-day*73.)/-v.z,1.,32.);
 gl_Position=projectionMatrix*v;
}`
export const particleFS=shared+`
varying float alpha;
void main(){
 float a=1.-smoothstep(.1,.5,length(gl_PointCoord-.5));
 gl_FragColor=vec4(mix(vec3(1.,.92,.29),vec3(1.,.62,.09),day),a*alpha);
}`
export const screenVS=`
varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
`
export const bloomFS=`
varying vec2 st;
uniform sampler2D source;
uniform vec2 stepUV;
uniform float first;
vec3 getPixel(float k){
 vec3 c=texture2D(source,st+stepUV*k).rgb;
 return first>.5?max(c-vec3(.74,.72,.68),0.):c;
}
void main(){
 vec3 c=.227*getPixel(0.)+.316*(getPixel(1.38)+getPixel(-1.38))+.07*(getPixel(3.23)+getPixel(-3.23));
 gl_FragColor=vec4(c,1.);
}`
export const gradeFS=`
varying vec2 st;
uniform sampler2D source,blurred;
uniform float glow,exposure;
void main(){
 vec3 c=texture2D(source,st).rgb+glow*texture2D(blurred,st).rgb;
 c=(c-.4)*1.055+.4;
 c*=exposure*(1.035-.31*dot(st-.5,st-.5));
 c+=.003*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5);
 gl_FragColor=vec4(c,1.);
}`
