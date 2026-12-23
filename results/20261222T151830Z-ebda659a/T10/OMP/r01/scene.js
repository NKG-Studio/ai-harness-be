import * as T from './three.module.js'
import * as S from './shaders.js'
import {buildIsland,randomStream} from './island.js'

const {PI,sin,cos,min,max,floor}=Math
const smooth=(a,b,x)=>T.MathUtils.smoothstep(x,a,b)
const vec=(x,y,z)=>new T.Vector3(x,y,z)
function noiseTexture() {
  const n=256,data=new Uint8Array(n*n*4),random=randomStream(891)
  function layer(size) {
    const grid=Float32Array.from({length:size*size},random)
    const at=(x,y)=>grid[(x%size)+size*(y%size)]
    return (i,j)=>{
      const x=i*size/n,y=j*size/n,u=floor(x),v=floor(y),a=smooth(0,1,x-u),b=smooth(0,1,y-v)
      return ((1-a)*at(u,v)+a*at(u+1,v))*(1-b)+((1-a)*at(u,v+1)+a*at(u+1,v+1))*b
    }
  }
  const [a,b,c,d,e]=[5,11,23,47,97].map(layer)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++) {
    const k=(i+n*j)*4
    data[k]=255*(.51*a(i,j)+.275*b(i,j)+.138*c(i,j)+.077*d(i,j))
    data[k+1]=255*(.62*c(i,j)+.27*d(i,j)+.11*e(i,j))
    data[k+2]=256*random();data[k+3]=255
  }
  const tex=new T.DataTexture(data,n,n)
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
  return tex
}
function updateLight(u,hour) {
  const phase=PI*(hour-6)/12,elev=sin(phase),sun=u.sunDir.value.set(-cos(phase),elev*.88,.64*elev-.38).normalize()
  const day=smooth(-.23,.21,elev),warmth=smooth(-.24,.045,elev)*(1-smooth(.055,.62,elev))
  u.day.value=day;u.warmth.value=warmth
  const dir=u.keyDir.value.copy(sun)
  if(elev<0)dir.negate()
  dir.y=max(.12,dir.y);dir.normalize()
  u.keyColor.value.set(.28,.38,.56).lerp(vec(.97,.915,.742),day).lerp(vec(1.15,.55,.23),warmth).multiplyScalar(smooth(0,.148,Math.abs(elev)))
  u.ambient.value.set(.127,.183,.31).lerp(vec(.462,.536,.61),day).lerp(vec(.58,.37,.419),warmth*.61)
  u.zenith.value.set(.022,.048,.146).lerp(vec(.056,.46,.847),day).lerp(vec(.26,.34,.61),warmth*.8)
  u.horizon.value.set(.192,.294,.452).lerp(vec(.864,.943,.953),day).lerp(vec(1.,.625,.333),warmth)
}
function makeLights(u,scene) {
  const random=randomStream(703),a=[]
  for(let i=0;i<145;i++) {
    const t=random()*PI*2,r=3.1+random()*3.8
    a.push(cos(t)*r,random()*2+.26,sin(t)*r)
  }
  a.push(...u.lamp.value.toArray())
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a,3))
  const lights=new T.Points(geo,new T.ShaderMaterial({uniforms:u,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`uniform float day,tick,wind,screenH;
    varying float strength;
    void main(){
      float seed=position.x*11.32+position.z*5.12;
      bool lamp=gl_VertexID==145;
      vec3 p=position.xyz;
      float t=tick*.73+seed;
      if(lamp)p+=normalize(cameraPosition-p)*.145;
      else p+=vec3(sin(t)*(.42+.29*wind),sin(1.7*t)*.19,cos(.64*t)*.56);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      gl_PointSize=clamp((lamp?1.53:.176)*screenH/gl_Position.w,1.,190.);
      strength=lamp?.89-.69*day:(.58+.42*sin(t*2.6))*(.94-.66*day);
    }`,fragmentShader:`varying float strength;
    void main(){float d=length(gl_PointCoord-.5)*2.; float v=pow(max(1.-d,0.),3.)+.72*(1.-smoothstep(.015,.179,d));gl_FragColor=vec4(1.,.793,.271,v*strength);}`
  }))
  lights.frustumCulled=false;scene.add(lights)
}
function birds(u,scene) {
  const p=[]
  for(let i=0;i<9;i++) for(const s of [-1,1])p.push(i,0,0,i,s*.65,.12,i,s*.39,-.04,i,s*.65,.12,i,s,.0,i,s*.39,-.04)
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  const mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:`
  uniform float tick;
  void main(){
    float i=position.x,t=.052*tick+.045*i+1.03;
    float r=18.+2.*sin(i*17.);
    vec3 c=vec3(cos(t)*r,5.8+sin(3.*t+i*11.)*.52,-sin(t)*r);
    c.xz+=vec2(cos(t+.56),-sin(t+.56))*position.y*.354;
    c.y+=position.z*.52+abs(position.y)*(.08+.115*sin(tick*4.6+i*32.));
    gl_Position=projectionMatrix*viewMatrix*vec4(c,1.);
  }`,fragmentShader:`uniform vec3 horizon;void main(){gl_FragColor=vec4(horizon*.32,1.);}`}))
  mesh.frustumCulled=false;scene.add(mesh)
}
export async function createScene(canvas) {
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})
  if(!gl)throw Error('需要 WebGL2，请开启浏览器硬件加速。')
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true})
  renderer.info.autoReset=false
  const camera=new T.PerspectiveCamera(38,1,.037,280),mirror=camera.clone(),scene=new T.Scene()
  const lightCamera=new T.OrthographicCamera(-8.4,8.4,8.4,-8.4,.1,38)
  const shadow=new T.WebGLRenderTarget(1536,1536,{depthTexture:new T.DepthTexture(1536,1536)})
  const reflection=new T.WebGLRenderTarget(1,1)
  const loader=new T.TextureLoader()
  const [grassTex,stoneTex]=await Promise.all(['grass.png','rock.png'].map(async path=>{
    const tex=await loader.loadAsync(path);tex.wrapS=tex.wrapT=T.RepeatWrapping;return tex
  }))
  const values={wind:1,tick:0,day:1,warmth:0,waves:1,haze:1,exposure:1,reflectivity:1,clouds:.63,shadowStrength:.9,mirrored:0,screenH:1,
    keyDir:vec(),sunDir:vec(),keyColor:vec(),ambient:vec(),zenith:vec(),horizon:vec(),lamp:vec(),field:null,noiseTex:noiseTexture(),grassTex,stoneTex,
    lightVP:new T.Matrix4(),mirrorVP:new T.Matrix4(),shadowTex:shadow.depthTexture,reflection:reflection.texture}
  const u=Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}]))
  const material=(vertexShader,fragmentShader,opts)=>new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,side:T.DoubleSide,...opts})
  const {field,lamps,landscape,island,meadow}=buildIsland(material(S.solidVert,S.solidFrag),material(S.farVert,S.farFrag))
  u.field.value=field;u.lamp.value.fromArray(lamps[0]);scene.add(island,meadow,landscape)
  const sky=new T.Mesh(new T.BoxGeometry(2,2,2),material(S.skyVert,S.skyFrag,{depthWrite:false,side:T.BackSide}))
  sky.frustumCulled=false;sky.renderOrder=9;scene.add(sky)
  const water=new T.Mesh(new T.PlaneGeometry(152,152,224,224).rotateX(-PI/2),material(S.waterVert,S.waterFrag,{side:T.FrontSide}))
  water.renderOrder=3;scene.add(water)
  makeLights(u,scene);birds(u,scene)
  // Only opaque island geometry casts. Mirror omits individual blades and particles.
  const casters=new T.Scene(),depthMat=material(S.shadowVert,'void main(){gl_FragColor=vec4(1.);}',{colorWrite:false})
  casters.add(new T.Mesh(island.geometry,depthMat))
  const mirrorScene=new T.Scene();mirrorScene.add(island.clone(),landscape.clone(),sky.clone())
  const forward=vec(),focus=vec(0,1,0)
  let lastShadow=-10,lastMirror=-10,lastHour=-1
  function resize(scale=1) {
    const w=Math.round(canvas.clientWidth*scale),h=Math.round(canvas.clientHeight*scale)
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=Math.max(44,2*Math.atan(.54/camera.aspect)*180/PI)
    camera.updateProjectionMatrix();mirror.projectionMatrix.copy(camera.projectionMatrix)
    reflection.setSize(Math.ceil(w*.5),Math.ceil(h*.5));u.screenH.value=h;lastMirror=-10
  }
  function render(t,settings,changed) {
    renderer.info.reset()
    const h=settings.hour
    for(const k of ['wind','waves','haze','exposure','reflectivity','shadowStrength','clouds'])u[k].value=settings[k]
    u.tick.value=t;updateLight(u,h)
    const discontinuity=Math.abs(h-lastHour)>.07;lastHour=h
    if(changed||discontinuity||t-lastShadow>1/24){
      lightCamera.position.copy(focus).addScaledVector(u.keyDir.value,17);lightCamera.lookAt(focus);lightCamera.updateMatrixWorld()
      u.lightVP.value.multiplyMatrices(lightCamera.projectionMatrix,lightCamera.matrixWorldInverse)
      renderer.setRenderTarget(shadow);renderer.render(casters,lightCamera);lastShadow=t
    }
    if(changed||discontinuity||t-lastMirror>1/30){
      camera.getWorldDirection(forward);mirror.position.copy(camera.position);mirror.position.y*=-1;forward.y*=-1
      mirror.up.set(0,-1,0);mirror.lookAt(forward.add(mirror.position));mirror.updateMatrixWorld()
      u.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
      u.mirrored.value=1;renderer.setRenderTarget(reflection);renderer.render(mirrorScene,mirror);u.mirrored.value=0;lastMirror=t
    }
    renderer.setRenderTarget(null);renderer.render(scene,camera)
  }
  return {camera,render,resize,renderer}
}
