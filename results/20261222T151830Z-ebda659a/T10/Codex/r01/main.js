import * as T from './three.module.js'
import {controls} from './assets.mjs'
import * as W from './world.js'
import * as S from './shaders.js'
const $=s=>document.querySelector(s),V=(...p)=>new T.Vector3(...p)
const canvas=$('canvas'),renderer=new T.WebGLRenderer({canvas,context:canvas.getContext('webgl2',{alpha:false,powerPreference:'high-performance'})})
renderer.info.autoReset=false
const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1,.045,360),mirror=camera.clone()
const shadowCam=new T.OrthographicCamera(-8,8,8,-8,.1,38)
const target=V(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
const rt=(n,opts)=>new T.WebGLRenderTarget(n,n,opts)
const shade=rt(2048,{depthTexture:new T.DepthTexture(2048,2048)}),reflection=rt(1),main=rt(1,{samples:4}),blurA=rt(1,{depthBuffer:false}),blurB=blurA.clone()
const defaults={camera:[.35,3.22,14.52],target:[0,1.96,0],hour:8.5,wind:1,waves:1,haze:1,reflectivity:1.21,lightPower:1,exposure:1,glow:.55,speed:1}
const U={}
for(const [k,value] of Object.entries({...defaults,lamps:W.lights,clock:0,day:1,dusk:0,sun:V(),key:V(),zenith:V(),horizon:V(),fogColor:V(),lightColor:V(),mirrorPass:0,shadowVP:new T.Matrix4(),mirrorVP:new T.Matrix4(),bathymetry:W.depthMap(),shadowMap:shade.depthTexture,mirrorTex:reflection.texture,source:main.texture,blurred:blurB.texture,stepUV:new T.Vector2(),first:1}))U[k]={value}
const shader=(vertexShader,fragmentShader,opts)=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:U,...opts})
function add(g,m,order){
 let obj=new T.Mesh(g,m);obj.frustumCulled=false;obj.renderOrder=order;scene.add(obj);return obj
}
const quad=new T.PlaneGeometry(2,2)
add(quad,shader(S.skyVS,S.skyFS,{depthWrite:false}),-1)
const solid=shader(S.solidVS,S.solidFS,{side:T.DoubleSide})
let island=add(W.island(),solid,0)
island.layers.enable(1)
add(W.distance(),solid,1)
add(W.cloudBank(),solid,2)
const water=add(new T.PlaneGeometry(116,116,280,280).rotateX(-Math.PI/2),shader(S.waterVS,S.waterFS,{side:T.DoubleSide}),3)
const motes=new T.Points(W.motes(),shader(S.particleVS,S.particleFS,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
scene.add(motes)
const halos=new T.Points(new T.BufferGeometry().setFromPoints(W.lights),shader(`
uniform float pixels;
void main(){
 vec4 v=viewMatrix*vec4(position,1.);
 v.xyz-=normalize(v.xyz)*.208;
 gl_Position=projectionMatrix*v;
 gl_PointSize=clamp(pixels/-v.z,1.,720.);
}`,`
uniform float day,clock;
void main(){
 float r=length(gl_PointCoord-.5);
 float glow=pow(max(.0,1.-2.*r),3.)*(.9+.075*sin(clock*8.));
 gl_FragColor=vec4(1.,.49,.058,glow*mix(.81,.08,day));
}`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
U.pixels={value:innerHeight*2.8}
scene.add(halos)
shadowCam.layers.set(1)
const shadowMat=shader(S.solidVS,'void main(){gl_FragColor=vec4(1.);}',{side:T.DoubleSide,colorWrite:false})
const bloom=shader(S.screenVS,S.bloomFS),grade=shader(S.screenVS,S.gradeFS)
const screen=new T.Mesh(quad,bloom);screen.frustumCulled=false
function resize(){
 let w=innerWidth,h=innerHeight
 U.pixels.value=h*2.8;renderer.setSize(w,h);main.setSize(w,h);reflection.setSize(Math.ceil(w*.6),Math.ceil(h*.6))
 for(let t of [blurA,blurB])t.setSize(Math.ceil(w/4),Math.ceil(h/4))
 camera.aspect=mirror.aspect=w/h
 camera.fov=mirror.fov=Math.max(45,2*Math.atan(.55*h/w)*180/Math.PI);camera.updateProjectionMatrix();mirror.updateProjectionMatrix()
}
resize();addEventListener('resize',resize)
function palette(){
 const theta=(controls.hour-6)*Math.PI/12
 let sun=U.sun.value.set(-.81*Math.cos(theta)-.11,Math.sin(theta),.67*Math.cos(theta)-.12).normalize(),key=U.key.value
 const step=T.MathUtils.smoothstep
 const day=U.day.value=step(sun.y,-.18,.29),dusk=U.dusk.value=Math.exp(-((sun.y/.24)**2))
 key.copy(sun).multiplyScalar(sun.y>=0?1:-1);key.y=Math.max(.12,key.y);key.normalize()
 function sky(k,n,d,s){
  const hex=a=>V(a>>16,(a>>8)&255,a&255).multiplyScalar(1/255)
  U[k].value.copy(hex(n)).lerp(hex(d),day).lerp(hex(s),dusk*.89)
 }
 sky('zenith',0x080d29,0x177ad0,0x553b76)
 sky('horizon',0x405780,0xfff5d4,0xff935d)
 sky('fogColor',0x233967,0x9fd4f4,0xd68782)
 U.lightColor.value.copy(V(.25,.36,.59)).lerp(V(.83,.704,.49),day).lerp(V(1.,.385,.133),dusk)
 U.lightColor.value.multiplyScalar(.21+.79*step(Math.abs(sun.y),0,.16))
 shadowCam.position.copy(key).multiplyScalar(18);shadowCam.lookAt(0,0,0)
 shadowCam.updateMatrixWorld()
 U.shadowVP.value.multiplyMatrices(shadowCam.projectionMatrix,shadowCam.matrixWorldInverse)
}
function draw(){
 renderer.info.reset()
 for(let k in defaults)U[k].value=controls[k]
 palette()
 scene.overrideMaterial=shadowMat
 renderer.setRenderTarget(shade);renderer.render(scene,shadowCam);scene.overrideMaterial=null
 mirror.position.copy(camera.position);mirror.position.y*=-1
 mirror.up.set(0,-1,0);mirror.lookAt(target.x,-target.y,target.z);mirror.updateMatrixWorld()
 U.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
 U.mirrorPass.value=1;water.visible=motes.visible=halos.visible=false
 renderer.setRenderTarget(reflection);renderer.render(scene,mirror)
 U.mirrorPass.value=0;water.visible=motes.visible=halos.visible=true
 renderer.setRenderTarget(main);renderer.render(scene,camera)
 screen.material=bloom
 U.first.value=1;U.source.value=main.texture;U.stepUV.value.set(1/blurA.width,0)
 renderer.setRenderTarget(blurA);renderer.render(screen,ortho)
 U.first.value=0;U.source.value=blurA.texture;U.stepUV.value.set(0,1/blurB.height)
 renderer.setRenderTarget(blurB);renderer.render(screen,ortho)
 screen.material=grade;U.source.value=main.texture
 renderer.setRenderTarget(null);renderer.render(screen,ortho)
}
const ui=$('aside'),panel=$('section'),sliders={},keys=new Set()
let playing=true,drag=null
function sync(){
 let t=Math.floor(controls.hour*60)%1440,fmt=v=>String(v).padStart(2,'0')
 $('#time').textContent=fmt(Math.floor(t/60))+':'+fmt(t%60)
 $('#play').textContent=playing?'Ⅱ':'▶'
 for(let [k,v] of Object.entries(sliders)){
  v.value=controls[k];v.nextSibling.textContent=k==='hour'?$('#time').textContent:Number(controls[k]).toFixed(2)
 }
}
for(let [key,label,max] of [['hour','时间',24],['wind','风力',3],['waves','波纹',2],['reflectivity','倒影',2],['haze','雾量',2],['lightPower','主光',2],['glow','辉光',2],['exposure','曝光',1.6],['speed','时速',6]]){
 let row=document.createElement('label')
 row.innerHTML=label+'<input type="range" min="0" step="0.01" max="'+max+'"><output></output>'
 $('#sliders').append(row)
 let input=sliders[key]=row.querySelector('input')
 input.oninput=()=>{controls[key]=+input.value;if(key==='hour')playing=false;sync()}
}
function apply(state,run=false){
 Object.assign(controls,state)
 keys.clear();drag=null;playing=run
 camera.position.fromArray(controls.camera);target.fromArray(controls.target)
 camera.lookAt(target);sync()
}
const baseReplay=window.replay
window.replay=o=>{
 baseReplay(o);apply(controls);ui.hidden=true
 draw()
 return controls
}
apply(defaults,true)
$('#menu').onclick=()=>panel.hidden=!panel.hidden
$('#play').onclick=()=>{playing=!playing;sync()}
$('#reset').onclick=()=>apply(defaults,true)
$('#sunset').onclick=()=>apply({camera:[-6.2,1.45,14.3],target:[0,2.1,0],hour:17.34,wind:.65})
$('#night').onclick=()=>apply({camera:defaults.camera,target:defaults.target,hour:23,wind:.85})
addEventListener('keydown',e=>{
 if(e.code==='Space'){e.preventDefault();if(!e.repeat)$('#play').click()}
 if(e.code==='KeyH'&&!e.repeat)ui.hidden=!ui.hidden
 keys.add(e.code)
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',()=>{keys.clear();drag=null})
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,e.button]}
canvas.onlostpointercapture=()=>drag=null
function update(){
 camera.lookAt(target)
 controls.camera=camera.position.toArray();controls.target=target.toArray()
}
canvas.onpointermove=e=>{
 if(!drag)return
 let free=drag[2]===2,dir=target.clone().sub(camera.position),s=new T.Spherical().setFromVector3(dir)
 s.theta-=(e.clientX-drag[0])*.004
 s.phi+=(e.clientY-drag[1])*.004*(free?1:-1)
 s.makeSafe();dir.setFromSpherical(s)
 if(free)target.copy(camera.position).add(dir)
 else{camera.position.copy(target).sub(dir);camera.position.y=Math.max(.13,camera.position.y)}
 drag=[e.clientX,e.clientY,drag[2]];update()
}
canvas.onwheel=e=>{
 let dir=camera.position.clone().sub(target)
 dir.setLength(T.MathUtils.clamp(dir.length()*Math.exp(e.deltaY*.001),.16,40))
 camera.position.copy(target).add(dir);camera.position.y=Math.max(.13,camera.position.y);update()
}
function fly(dt){
 if(!keys.size)return
 let axis=(a,b)=>Number(keys.has('Key'+a))-Number(keys.has('Key'+b))
 let dir=V(axis('D','A'),0,axis('S','W')).applyQuaternion(camera.quaternion)
 dir.y+=axis('E','Q');dir.multiplyScalar(dt*(keys.has('ShiftLeft')?9:3))
 dir.y=Math.max(dir.y,.13-camera.position.y)
 camera.position.add(dir);target.add(dir);update()
}
let lastUI=0,last=performance.now(),frames=0,stamp=last
function tick(now){
 let dt=Math.min(.09,Math.max(0,(now-last)*.001));last=now
 U.clock.value+=dt;fly(dt)
 if(playing){controls.hour=(controls.hour+dt*.08*controls.speed)%24;if(now-lastUI>100){sync();lastUI=now}}
 draw()
 frames++
 if(now-stamp>750){$('#fps').textContent=Math.round(frames*1000/(now-stamp))+' FPS';stamp=now;frames=0}
 requestAnimationFrame(tick)
}
requestAnimationFrame(tick)
window.sceneInfo=()=>({state:{...controls},playing,clock:U.clock.value,width:canvas.width,height:canvas.height,...renderer.info.render})


