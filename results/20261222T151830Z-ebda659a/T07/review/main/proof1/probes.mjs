import {chromium} from '../runtime/playwright-core/index.mjs'
import {serve as left} from '../work1/OMP/server.mjs'
import {serve as right} from '../work1/Codex/local.mjs'
import fs from 'node:fs'
const root=process.cwd()
process.chdir('work1/Codex')
const b=await chromium.launch({channel:'chrome',headless:true})
try{
for(const id of ['OMP','Codex']){
 const L=id==='OMP',server=L?await left(0,'bench'):(await right()).server
 const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
 try{
 await p.goto('http://127.0.0.1:'+server.address().port+(L?'/blank':'/scene.mjs'))
 const data=await p.evaluate(async L=>{
  const {FlightRecorder,recorder}=await import(L?'/recorder.mjs':'/flight.mjs')
  const radius=L?16:8,capacity=L?16:12
  const {prepare,cached,hasArea}=await import('/terrain.mjs')
  await prepare([0,1,2,3])
  const hit=L?cached:hasArea
  const samples=Array.from({length:840},(_,tick)=>{const zone=3-Math.abs(3-Math.floor(tick/120));return {tick,zone,stones:70+zone*40,ms:6}})
  function make(){return L?new FlightRecorder(samples,25):recorder()}
  function check(ticks){
   const probe=make()
   for(const s of samples){
    const t=s.tick
    s.ms=ticks.includes(t)?35:6
    if(L){probe.record(t,true,t+.1,t+.2,t+.3);probe.complete(t)}
    else{probe.stage(t,s.zone,s.stones,t*10,false,t+.1,t+.2,-1,0);probe.finish(t,s.ms)}
   }
   if(!L)probe.export()
   const windows=L?probe.windows():window.diag.events.map(e=>({tick:e.trigger,frames:Array.from({length:e.count},(_,j)=>Object.fromEntries(window.diag.fields.map((k,i)=>[k,e.rows[j*11+i]])))}))
   const triggers=samples.filter(s=>s.ms===35||L&&s.tick%120===0).map(s=>s.tick)
   const errors=[]
   for(const [i,w] of windows.entries()){
    const lo=Math.max(0,w.tick-radius),hi=Math.min(839,w.tick+radius)
    if(triggers[i]!==w.tick||w.frames.length!==hi-lo+1)errors.push([i,'bounds'])
    for(const [j,f] of w.frames.entries()){
     const t=lo+j
     if(f.tick!==t||f.areaMs!==t+.1||f.drawMs!==t+.2||f.ms!==samples[t].ms||f.zone!==samples[t].zone)errors.push([i,j])
    }
   }
   const dropped=L?probe.dropped:window.diag.dropped
   if(dropped!==Math.max(0,triggers.length-capacity)||windows.length!==Math.min(capacity,triggers.length))errors.push('capacity')
   return {triggers:triggers.length,dropped,clips:windows.map(w=>[w.tick,w.frames[0].tick,w.frames.at(-1).tick]),errors}
  }
  const edges=check([0,1,250,251,252,838,839]),overflow=check(samples.map(s=>s.tick))
  const rounds=100
  let sink=0
  function measure(on){
   const start=performance.now()
   for(let i=0;i<rounds;i++){
    const r=on?make():null
    for(let t=0;t<840;t++){
     const a=performance.now(),s=samples[t]
     if(r){
      const h=hit(s.zone),x=performance.now(),y=performance.now()
      if(L){const z=performance.now();r.record(t,h,y-x,performance.now()-z,performance.now()-a);r.complete(t)}
      else{r.stage(t,s.zone,s.stones,a,!h,y-x,performance.now()-y,-1,0);r.finish(t,s.ms)}
     }
     sink+=a+s.zone
    }
    if(r){if(!L)r.export();sink+=L?r.triggers.length:window.diag.events.length}
   }
   return performance.now()-start
  }
  const tests=[]
  for(const spikes of [false,true]){
   for(const s of samples)s.ms=spikes&&s.tick<480&&s.tick%120<2?35:6
   const pairs=[]
   for(let i=0;i<4;i++){
    const a=measure(i%2===0),b=measure(i%2===1)
    const [on,off]=i%2?[b,a]:[a,b]
    pairs.push({on,off,us:(on-off)*1000/(840*rounds)})
   }
   const warmup=pairs.shift()
   tests.push({spikes,warmup,pairs,medianUs:pairs.map(a=>a.us).sort((a,b)=>a-b)[1]})
  }
  return {edges,overflow,tests,sink,rounds,nPerSide:840*rounds,note:'Synthetic timing, starts with cached terrain. Includes recorder allocation and automatic export if any, excludes optional inspection, RAF waiting and game work.'}
 },L)
 fs.writeFileSync(root+'/proof1/'+id+'-probes.json',JSON.stringify(data,null,2))
 console.log(id,data.edges.errors,data.overflow.errors,data.tests.map(t=>t.medianUs))
 }finally{await p.close();server.close()}
}
}finally{await b.close()}