import * as T from './three.module.js'
import {controls} from './assets.mjs'
import {createScene} from './scene.js'

const $=s=>document.querySelector(s),canvas=$('#lake'),hud=$('main'),panel=$('aside')
const home={camera:[5.4,3.82,14.7],target:[0,1.96,0]}
const initial={wind:1,waves:1,reflectivity:1.17,shadowStrength:.88,clouds:.65,haze:1.07,exposure:1,scale:1,speed:1}
const settings=Object.assign(controls,initial,home)
const applyReplay=window.replay
let playing=true,dirty=true,scene,drag=null,t=0,previous=0
const target=new T.Vector3(),held=new Set(),forward=new T.Vector3(),right=new T.Vector3(),offset=new T.Vector3(),polar=new T.Spherical()
const rows=[]
function placeCamera(){
  target.fromArray(settings.target);scene.camera.position.fromArray(settings.camera);scene.camera.lookAt(target);dirty=true
}
function syncCamera(){
  const cam=scene.camera
  cam.lookAt(target);settings.camera=cam.position.toArray();settings.target=target.toArray();dirty=true
}
function clock(){
  const h=settings.hour,m=Math.floor(h*60+1e-5),fmt=n=>String(n).padStart(2,'0')
  $('time').textContent=`${fmt(Math.floor(m/60))}:${fmt(m%60)}`
  $('#hour').value=h;$('#period use').setAttribute('href',h>=6&&h<18?'#sun':'#moon')
}
function play(on){playing=on;$('#run use').setAttribute('href',on?'#pause':'#play')}
function resize(){scene.resize(settings.scale);dirty=true}
function showPanel(open){panel.hidden=!open;$('#toggle').setAttribute('aria-expanded',String(open))}
function refresh(){
  for(const {input,output,key,decimals} of rows){
    input.value=settings[key];output.textContent=settings[key].toFixed(decimals)
    input.style.setProperty('--fill',`${(input.value-input.min)/(input.max-input.min)*100}%`)
  }
  $('#breeze span').textContent=settings.wind.toFixed(1);clock()
}
for(const [key,label,min,max,step] of [
  ['wind','风力',0,3,.1],['waves','波纹',0,2,.05],['reflectivity','倒影',0,2,.01],['shadowStrength','阴影',0,1,.01],['clouds','云量',0,1,.01],
  ['haze','雾浓度',0,2,.01],['exposure','曝光',.6,1.6,.01],['speed','时间倍率',.1,10,.1],['scale','分辨率',.5,1.5,.05]
]){
  const row=document.createElement('label'),input=document.createElement('input'),output=document.createElement('span')
  row.append(label,input,output);$('#sliders').append(row)
  Object.assign(input,{id:key,type:'range',min,max,step});rows.push({input,output,key,decimals:step===.1?1:2})
  input.oninput=()=>{settings[key]=input.valueAsNumber;if(key==='scale'&&scene)resize();refresh();dirty=true}
}
window.replay=o=>{
  held.clear();drag=null;play(false);applyReplay(o);refresh();dirty=true
  if(scene){placeCamera();if('scale' in o)resize();scene.render(t,settings,true)}
  return settings
}
$('#hour').oninput=e=>{play(false);settings.hour=e.target.valueAsNumber;clock();dirty=true}
$('#run').onclick=()=>play(!playing)
$('#toggle').onclick=()=>showPanel(panel.hidden)
$('#breeze').onclick=()=>{showPanel(true);$('#wind').focus()}
$('#defaults').onclick=()=>{Object.assign(settings,initial);resize();refresh()}
$('#home').onclick=()=>{Object.assign(settings,home);placeCamera()}
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
  canvas.focus();canvas.setPointerCapture(e.pointerId);showPanel(false)
  drag={x:e.clientX,y:e.clientY,look:e.button===2||e.altKey,pan:e.button===1}
}
canvas.onpointerup=canvas.onpointercancel=()=>drag=null
canvas.onpointermove=e=>{
  if(!drag||!scene)return
  const {camera}=scene,dx=e.clientX-drag.x,dy=e.clientY-drag.y
  drag.x=e.clientX;drag.y=e.clientY
  if(drag.pan){
    const k=camera.position.distanceTo(target)/canvas.clientHeight*.68
    offset.set(-dx*k,dy*k,0).applyQuaternion(camera.quaternion);translate(offset)
  }else{
    const pivot=drag.look?camera.position:target,moving=drag.look?target:camera.position
    polar.setFromVector3(offset.subVectors(moving,pivot));polar.theta-=dx*.005
    polar.phi=T.MathUtils.clamp(polar.phi+dy*(drag.look?.005:-.005),.03,Math.PI-.03)
    moving.copy(pivot).add(offset.setFromSpherical(polar));camera.position.y=Math.max(.11,camera.position.y)
  }
  syncCamera()
}
canvas.onwheel=e=>{
  e.preventDefault();if(!scene)return
  const pos=scene.camera.position,d=pos.distanceTo(target),next=T.MathUtils.clamp(d*Math.exp(e.deltaY*.001),.38,56)
  pos.sub(target).setLength(next).add(target);pos.y=Math.max(.11,pos.y);syncCamera()
}
function translate(v){
  const pos=scene.camera.position
  v.y=Math.max(v.y,.11-pos.y);pos.add(v);target.add(v)
}
window.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!scene)return
  const k=e.code
  if(k==='Space')e.preventDefault()
  if(e.repeat)return
  if(k==='KeyH')hud.hidden=!hud.hidden
  if(k==='KeyP'){hud.hidden=false;showPanel(panel.hidden)}
  if(k==='KeyF')$('#full').click()
  if(k==='Space')play(!playing)
  if(k==='KeyR')$('#home').click()
  held.add(k)
}
window.onkeyup=e=>held.delete(e.code)
window.onblur=()=>{held.clear();drag=null}
function walk(dt){
  const axis=(a,b)=>Number(held.has(a))-Number(held.has(b))
  const x=axis('KeyD','KeyA'),y=axis('KeyE','KeyQ'),z=axis('KeyW','KeyS')
  if(!x&&!y&&!z)return
  scene.camera.getWorldDirection(forward);right.crossVectors(forward,scene.camera.up).normalize()
  offset.copy(forward).multiplyScalar(z).addScaledVector(right,x);offset.y+=y
  translate(offset.normalize().multiplyScalar(dt*(held.has('ShiftLeft')||held.has('ShiftRight')?9:3)));syncCamera()
}
let frames=0,lastStats=0,lastMinute=-1
function animate(now){
  const dt=previous?Math.min((now-previous)/1000,.1):0;previous=now;t+=dt
  if(playing){
    settings.hour=(settings.hour+dt*settings.speed/15)%24
    const minute=Math.floor(settings.hour*60)
    if(minute!==lastMinute){clock();lastMinute=minute}
  }
  if(held.size)walk(dt)
  scene.render(t,settings,dirty);dirty=false
  frames++
  if(now-lastStats>=750){
    if(!panel.hidden)$('#stats').textContent=`${canvas.width} × ${canvas.height}　${(frames*1000/(now-lastStats)).toFixed(1)} FPS`
    lastStats=now;frames=0
  }
  requestAnimationFrame(animate)
}
try{
  scene=await createScene(canvas);placeCamera();refresh();resize();window.addEventListener('resize',resize)
  window.lakeView={get state(){return {camera:scene.camera.position.toArray(),target:target.toArray(),hour:settings.hour,wind:settings.wind,playing,tick:t}},get metrics(){return {...scene.renderer.info.render}}}
  requestAnimationFrame(animate);$('#loading').hidden=true;hud.hidden=false
}catch(e){$('#loading').textContent=e.message;console.error(e)}
