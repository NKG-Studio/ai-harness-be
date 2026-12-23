import {chromium} from '../runtime/playwright-core/index.mjs'
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const path=JSON.parse(fs.readFileSync('private/path.json','utf8').replace(/^\uFEFF/,''))
const pub={camera:[0,6,15],target:[0,0,0],hour:9,wind:1}
for(const [id,port] of [['OMP',8080],['Codex',8010]]){
 const left=port===8080,dir='proof1/'+id+'/',cwd='work1/'+id
 fs.mkdirSync(dir,{recursive:true})
 const out={id,errors:[],assets:{},requests:[],states:{},stats:{},controls:{}}
 for(let name of fs.readdirSync('public').filter(x=>x!=='README.md'))out.assets[name]=fs.readFileSync('public/'+name).equals(fs.readFileSync(cwd+'/'+name))
 const save=()=>fs.writeFileSync(dir+'run.json',JSON.stringify(out,null,2))
 const srv=spawn(process.execPath,['server.mjs'],{cwd,windowsHide:true})
 let b
 try{
 await Promise.race([once(srv.stdout,'data'),once(srv,'exit').then(()=>{throw Error('port busy')})])
 b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking','--disable-sync','--no-first-run']})
 const url='http://127.0.0.1:'+port+'/'
 const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
 p.on('request',r=>out.requests.push(r.url().replace(url,'')))
 p.on('pageerror',e=>out.errors.push(e.message))
 p.on('console',m=>{if(['error','warning'].includes(m.type()))out.errors.push(m.text())})
 await p.goto(url)
 await p.waitForFunction(()=>window.lakeView?.state.tick>.3||window.sceneInfo?.().clock>.3)
 out.chrome=b.version()
 out.gl=await p.evaluate(()=>{let gl=document.querySelector('canvas').getContext('webgl2');return [gl.getParameter(gl.VERSION),gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),devicePixelRatio]})
 console.log(id,out.gl)
 const state=async key=>out.states[key]=await p.evaluate(()=>{let a=window.sceneInfo?.(),c=document.querySelector('canvas');return {...(a?{...a.state,playing:a.playing,tick:a.clock}:lakeView.state),size:[c.width,c.height],err:c.getContext('webgl2').getError()}})
 const wait=n=>p.waitForTimeout(n),key=k=>p.keyboard.press(k)
 const replay=async o=>{await p.evaluate(o=>{window.replay(o)},o);await wait(110)}
 const shot=async n=>{await state(n);await p.screenshot({path:dir+n+'.jpg',quality:94});save()}
 await shot('start')
 if(left)await key('h')
 for(let mode of ['public','fast','night']){
 let runs=[]
 for(let i=0;i<=3;i++){
 await replay(mode==='night'?{camera:[1.4,1.55,5.4],target:[.45,2,0],hour:23,wind:3}:pub)
 if(mode==='fast'){await p.keyboard.down('Shift');await p.keyboard.down('d')}
 await state(mode+i+'before')
 let dt=await p.evaluate(()=>new Promise(resolve=>{
 let t0,last,dt=[]
 function step(){let t=performance.now();if(last)dt.push(+(t-last).toFixed(3));else t0=t;last=t;if(t-t0>=2200)resolve(dt);else requestAnimationFrame(step)}
 requestAnimationFrame(step)}))
 if(mode==='fast'){await p.keyboard.up('d');await p.keyboard.up('Shift')}
 await state(mode+i+'after')
 let s=dt.slice().sort((a,b)=>a-b),q=x=>s[Math.ceil(x*s.length)-1]
 runs.push({run:i||'warmup',n:s.length,fps:+(s.length*1000/dt.reduce((a,b)=>a+b)).toFixed(2),p50:q(.5),p95:q(.95),p99:q(.99),max:q(1),over16_67:s.filter(x=>x>16.67).length})
 fs.writeFileSync(dir+mode+i+'.json',JSON.stringify(dt))
 }
 const median=Object.fromEntries(Object.keys(runs[1]).slice(1).map(k=>[k,runs.slice(1).map(o=>o[k]).sort((a,b)=>a-b)[1]]))
 console.log(mode,median);out.stats[mode]={runs,median};save()
 if(mode==='fast')await shot('fast')
 }
 await replay(pub);await shot('public')
 for(let [i,[camera,hour,wind,width,height]] of path.entries()){
 await p.setViewportSize({width,height});let o={camera,target:[0,0,0],hour,wind};await replay(o)
 let a=await state('pre'+i);await wait(450);await shot('path'+i)
 for(let v of [a,out.states['path'+i]]){
 for(let k in o)assert.deepEqual(v[k],o[k]);assert.equal(v.playing,false);assert.deepEqual(v.size,[width,height])}
 }
 for(let [name,camera,target,hour,wind] of [
 ['bank',[-2.9,1.02,6.85],[-.4,.44,3.52],14,3],
 ['plants',[3,2,3],[0,1.4,0],13,3],
 ['sunset',[-6.2,1.45,14.3],[0,2.1,0],17.34,.65],
 ['late',[5.7,1.86,10.9],[.25,1.92,1.65],23.4,.5],
 ['edge',[0,2,12],[0,2,0],17.999,0],
 ['edge2',[0,2,12],[0,2,0],18.001,0],
 ['sky',[0,2,12],[0,5,0],9,1]]){
 await replay({camera,target,hour,wind});await shot(name)
 if(['sky','plants','bank'].includes(name)){await wait(name==='sky'?2500:540);await shot(name+'B')}
 }
 await replay({...pub,hour:0,wind:0});await state('zero');await replay({...pub,hour:24,wind:3});await state('end');await key('Space');await wait(250);await state('wrapped');await key('Space')
 await key('h');if(left)await key('p');else await p.click('#menu')
 await shot('panel')
 let inputs=p.locator('input[type=range]')
 for(let j=0;j<await inputs.count();j++){let el=inputs.nth(j),name=await el.evaluate(e=>e.id||e.parentElement.firstChild.textContent);await el.press('Home');let lo=await el.inputValue();await el.press('End');out.controls[name]=[lo,await el.inputValue()];await state(name)}
 await shot('max');await p.click(left?'#defaults':'#reset');await replay(pub)
 if(left)await key('h')
 await p.mouse.move(900,470);for(let button of ['left','right']){await p.mouse.down({button});await p.mouse.move(button==='left'?1050:880,button==='left'?495:440,{steps:6});await p.mouse.up({button});await state(button)}
 await p.mouse.wheel(0,-155);await wait(100);await state('wheel')
 for(let k of 'wasdqe'){await p.keyboard.down(k);await wait(125);await p.keyboard.up(k);await state(k)}
 await shot('moved')
 console.log(out.errors,out.controls)
 }finally{save();if(b)await b.close();srv.kill()}
}
