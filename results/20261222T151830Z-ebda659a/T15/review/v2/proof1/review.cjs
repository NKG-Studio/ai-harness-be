const fs=require('fs'),path=require('path'),{spawn}=require('child_process')
const out='proof1/'
const save=(name,url)=>fs.writeFileSync(out+name,Buffer.from(url.split(',')[1],'base64'))
process.env.TMP=process.env.TEMP=path.resolve('trial1')
const {chromium}=require('../runtime/playwright-core')
const keys=[0,120,280,440,560,720,960,1200],between=[200,360,510,830,1080],variants=[[440,120,140,.65],[720,190,145,.8]]
const ref='data:image/png;base64,'+fs.readFileSync('public/tide.png').toString('base64')
async function run(){
 const b=await chromium.launch({channel:'chrome',args:['--disable-background-networking','--no-proxy-server']})
 const log={keys,between,variants,playback:'1x, loop off, native replay, sampled at first displayed time >= each 80ms mark',measure:'Foreground union = reference or output max channel rise over [9,16,32] > threshold. IoU = intersection/union. MAE = mean absolute RGB error on union. Center = x within 10px of anchor and y within 12px.'}
 try{
 for(const side of ['left','right']){
 const srv=spawn(process.execPath,['server.cjs'],{cwd:'trial1/'+side,stdio:['ignore','pipe','ignore'],windowsHide:true})
 try{
 await new Promise((ok,no)=>{srv.stdout.once('data',ok);srv.once('exit',()=>no(Error('server')))})
 const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1,serviceWorkers:'block'})
 const base='http://127.0.0.1:8080/', requests=[]
 await p.route('**/*',r=>{const url=r.request().url(); if(!url.startsWith(base))return r.abort();requests.push(url.slice(base.length));return r.continue()})
 await p.goto(base);await p.waitForTimeout(1800)
 const live=await p.evaluate(async()=>{
 const $=id=>document.getElementById(id),c=$('effect')
 window.renderAt(0); $('loop').checked=false
 const sheet=document.createElement('canvas');sheet.width=1280;sheet.height=1600
 const ctx=sheet.getContext('2d'),times=[]
 const stream=c.captureStream(),chunks=[],rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:6000000})
 rec.ondataavailable=e=>chunks.push(e.data)
 const done=new Promise(ok=>rec.onstop=ok)
 rec.start();($('replay')||$('restart')).click()
 await new Promise(ok=>{
 function sample(){
 const t=+$('time').value
 while(times.length<16&&t>=times.length*80){let n=times.length;times.push(t);ctx.drawImage(c,n%4*320,Math.floor(n/4)*320)}
 if(t<1200)requestAnimationFrame(sample);else ok()
 }
 sample()
 })
 rec.stop();await done;stream.getTracks().forEach(t=>t.stop())
 const video=await new Promise(ok=>{const f=new FileReader;f.onload=()=>ok(f.result);f.readAsDataURL(new Blob(chunks,{type:'video/webm'}))})
 return {video,sheet:sheet.toDataURL(),times}
 })
 save(side+'.webm',live.video);save(side+'-play.png',live.sheet)
 const result=await p.evaluate(async({keys,between,variants,ref})=>{
 const c=document.getElementById('effect'),ctx=c.getContext('2d')
 const sheet=(w,h)=>{const a=document.createElement('canvas');a.width=w*320;a.height=h*320;return a.getContext('2d')}
 const k=sheet(4,2),m=sheet(3,2),v=sheet(2,1),r=sheet(4,2)
 const im=new Image;im.src=ref;await im.decode();r.drawImage(im,0,0)
 const pix=(g,x=0,y=0)=>g.getImageData(x,y,320,320).data
 const report={},seen={}
 for(const [i,t] of keys.entries()){
 renderAt(t);seen[t]=c.toDataURL()
 const x=i%4*320,y=(i>>2)*320;k.drawImage(c,x,y)
 const a=pix(r,x,y),b=pix(ctx)
 function stats(f){
 let u=0,n=0,err=0
 for(let j=0;j<a.length;j+=4){
 const on=d=>Math.max(d[j]-9,d[j+1]-16,d[j+2]-32)>f
 if(on(a)||on(b)){u++;if(on(a)&&on(b))n++;for(let h=0;h<3;h++)err+=Math.abs(a[j+h]-b[j+h])}
 }
 return {union:u,iou:u?+(n/u).toFixed(4):null,mae:u?+(err/u/3).toFixed(2):null}
 }
 function center(d){
 let s=[0,0,0]
 for(let y=158;y<=182;y++)for(let x=150;x<=170;x++)for(let i=0;i<3;i++)s[i]+=d[(y*320+x)*4+i]
 return s.map(z=>Math.round(z/525))
 }
 report[t]={over20:stats(20),over100:stats(100),centerRef:center(a),center:center(b)}
 }
 between.forEach((t,i)=>{renderAt(t);m.drawImage(c,i%3*320,Math.floor(i/3)*320)})
 variants.forEach((a,i)=>{renderAt(...a);v.drawImage(c,i*320,0)})
 const repeat=[720,0,440,960,120,560,1200,280].every(t=>{renderAt(t);return seen[t]===c.toDataURL()})
 return {k:k.canvas.toDataURL(),m:m.canvas.toDataURL(),v:v.canvas.toDataURL(),report,repeat}
 },{keys,between,variants,ref})
 for(const [name,s] of Object.entries({keys:result.k,between:result.m,params:result.v}))save(side+'-'+name+'.png',s)
 log[side]={requests,times:live.times,repeat:result.repeat,frames:result.report}
 await p.close()
 }finally{srv.kill();await new Promise(ok=>srv.once('exit',ok))}
 }
 fs.writeFileSync(out+'results.json',JSON.stringify(log,null,2))
 }finally{await b.close()}
}
run().catch(e=>{console.log(e.message.split('\n')[0].replaceAll(process.cwd(),'.'));process.exitCode=1})

