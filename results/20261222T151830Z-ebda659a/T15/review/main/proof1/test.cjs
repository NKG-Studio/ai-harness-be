const fs=require('fs'),{spawn}=require('child_process'),{chromium}=require('../runtime/playwright-core')
const ids=['Codex','OMP']
const keys=[0,120,280,440,560,720,960,1200], mids=[200,360,510,830,1080], variants=[[440,120,140,.65],[720,190,145,.8]]
const round=x=>+x.toFixed(3)
function stat(a){
 const b=[...a].sort((a,b)=>a-b), q=p=>b[Math.ceil(p*a.length)-1]
 return {n:a.length,mean:round(a.reduce((x,y)=>x+y)/a.length),p50:q(.5),p95:q(.95),p99:q(.99),max:b.at(-1)}
}
async function run(id){
 const cwd='work1/'+id, out='proof1/'+id+'-', save=(k,v)=>fs.writeFileSync(out+k,JSON.stringify(v,null,2)), bin=(k,v)=>fs.writeFileSync(out+k,Buffer.from(v.split(',')[1],'base64'))
 if(!fs.existsSync(cwd))fs.cpSync(id+'/r01',cwd,{recursive:true,filter:x=>!x.endsWith('tide.png')})
 const server=spawn(process.execPath,['server.cjs'],{cwd,stdio:['ignore','pipe','ignore']})
 let browser
 try {
 const url=await new Promise((r,j)=>{server.once('exit',()=>j(Error('server')));server.stdout.once('data',d=>r(d.toString().trim()))})
 if(url!=='http://127.0.0.1:8080/')throw Error('url')
 browser=await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu','--disable-background-networking']})
 const p=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1,serviceWorkers:'block'})
 const log={files:fs.readdirSync(cwd),requests:[],blocked:[],errors:[],engine:browser.version(),node:process.version}
 p.on('pageerror',e=>log.errors.push(e.name))
 await p.route('**/*',r=>{let u=r.request().url();if(u.startsWith(url)){log.requests.push(u.slice(url.length));return r.continue()}log.blocked.push(new URL(u).protocol);return r.abort()})
 await p.goto(url)
 const gpu=await (await browser.newBrowserCDPSession()).send('SystemInfo.getInfo')
 log.backend=gpu.gpu.featureStatus
 await p.evaluate(()=>{
 window.c=document.querySelector('#effect');window.at=()=>+document.querySelector('#time').value
 window.restartButton=document.querySelector('#restart,#replay')
 window.ctx0=c.getContext('2d')
 window.snap=(...args)=>{if(args.length)renderAt(...args);return c.toDataURL()}
 })
 const state=()=>p.evaluate(()=>[at(),snap()])
 const a=await state();await p.waitForTimeout(150);const b=await state()
 log.start=await p.evaluate(()=>[innerWidth,innerHeight,devicePixelRatio,c.width,c.height,typeof renderAt])
 log.autoplay=[a[0],b[0],a[1]!==b[1]]
 const img=await p.evaluate(()=>snap(440));await p.waitForTimeout(160)
 log.stopped=img===(await state())[1]
 await p.locator('main').screenshot({path:out+'ui.png'})
 const sets=[...keys.map(t=>[t]),...mids.map(t=>[t]),...variants,[396.75,132.5,141.5,1.2],[368.25,142.5,190.6,1.17],[560,15,306,1.7],[440,310,10,.35]]
 const frames=await p.evaluate(sets=>sets.map(args=>snap(...args)),sets)
 log.repeat=await p.evaluate(({sets,frames})=>[7,3,13,11,0,5,14,17,12,4,1,15,6,16,8,2,18,9,10].map(i=>{
 let args=sets[i];return [args,snap(...(args.length===1?[args[0],160,170,1]:args))===frames[i]]
 }),{sets,frames})
 for(const [i,args] of sets.entries())bin(args.join('_')+'.png',frames[i])
 const pause=id===ids[0]?'#play':'#pause'
 const drag=async(selector,x1,y1,x2,y2)=>{
 const {x,y,width:w,height:h}=await p.locator(selector).boundingBox()
 await p.mouse.move(x+x1*w,y+y1*h);await p.mouse.down();await p.mouse.move(x+w*x2,y+h*y2,{steps:5});await p.mouse.up()
 }
 await p.click('#play');await p.waitForTimeout(145);await p.click(pause)
 const f=await state();await p.waitForTimeout(155);const g=await state()
 log.resumePause=[atInitial(sets,10),f[0],g[0],f[1]===g[1]]
 function atInitial(s,i){return s[i][0]}
 await drag('#time',.24,.5,.5,.5)
 const h=await state();await p.waitForTimeout(130)
 log.seek=[h[0],(await state())[1]===h[1],await p.evaluate(t=>snap()===snap(t),h[0])]
 await drag('#effect',.5,.5,120/320,140/320)
 await p.locator('#scale').press('ArrowRight')
 log.cast=await p.evaluate(()=>[...['x','y','scale'].map(i=>+document.getElementById(i).value),snap()===snap(at(),120,140,1.01)])
 await p.click('#reset')
 await p.locator('#loop').uncheck()
 async function rate(s){
 if(id===ids[0])await p.selectOption('#speed',s===.5?'.5':String(s));else await p.click('[data-rate="'+s+'"]')
 }
 async function playback(){return p.evaluate(async()=>{
 const start=performance.now();restartButton.click()
 const ticks=[[0,at()]]
 do{const t=await new Promise(requestAnimationFrame);ticks.push([+(t-start).toFixed(2),at()]);if(t-start>4000)break}while(at()<1200)
 return ticks
 })}
 log.speed={}
 for(const s of [.5,2,1]){await rate(s);const ticks=await playback();log.speed[s]={first:ticks[0],middle:ticks[ticks.length>>1],last:ticks.at(-1),blank:(await state())[1]===frames[0]}}
 const perf={method:'Chrome --disable-gpu; 1x default replay rAF intervals, then 120 renderAt + 1px reads at 5+10*i ms, one warmup and three recorded runs. ms. nearest rank.',runs:[]}
 for(let i=0;i<4;i++){
 const ticks=await playback(),dt=ticks.slice(2).map(([t],j)=>round(t-ticks[j+1][0]))
 const draw=await p.evaluate(()=>Array.from({length:120},(_,i)=>{
 const t=performance.now();renderAt(5+10*i);ctx0.getImageData(160,170,1,1);return +(performance.now()-t).toFixed(3)
 }))
 const result={duration:ticks.at(-1)[0],intervals:stat(dt),drawRead:stat(draw),ticks,dt,draw}
 if(!i)perf.warmup=result;else perf.runs.push(result)
 }
 const med=a=>a.sort((a,b)=>a-b)[1]
 perf.median={duration:med(perf.runs.map(x=>x.duration))}
 for(const key of ['intervals','drawRead'])perf.median[key]=Object.fromEntries(Object.keys(perf.runs[0][key]).map(k=>[k,med(perf.runs.map(x=>x[key][k]))]))
 save('perf.json',perf)
 console.log(id,perf.median)
 for(const args of [[0],[0,120,140,.65],[0,190,145,.8]]){
 const record=await p.evaluate(async args=>{
 renderAt(...args)
 const stream=c.captureStream(60),rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9',videoBitsPerSecond:8000000})
 const parts=[],end=new Promise(r=>rec.onstop=r);rec.ondataavailable=e=>parts.push(e.data)
 rec.start();restartButton.click();const start=performance.now(),ticks=[]
 do{await new Promise(requestAnimationFrame);ticks.push([+(performance.now()-start).toFixed(1),at()])}while(at()<1200&&performance.now()-start<3000)
 await new Promise(r=>setTimeout(r,70));rec.stop();await end;stream.getTracks().forEach(t=>t.stop())
 const reader=new FileReader();const data=await new Promise(r=>{reader.onload=()=>r(reader.result);reader.readAsDataURL(new Blob(parts,{type:'video/webm'}))})
 return {data,ticks}
 },args)
 const name='play'+args.join('_');bin(name+'.webm',record.data);save(name+'.json',record.ticks)
 }
 const scan=await p.evaluate(()=>{
 const rows=[];let last
 for(let t=0;t<=1200;t+=5){
 renderAt(t);let data=ctx0.getImageData(0,0,320,320).data,change=0,energy=0,count=0,peak=0
 for(let i=0;i<data.length;i+=4){
 let m=Math.max(data[i]-9,data[i+1]-16,data[i+2]-32)
 energy+=m;peak=Math.max(peak,m);count+=m>20
 if(last)change+=Math.abs(data[i]-last[i])+Math.abs(data[i+1]-last[i+1])+Math.abs(data[i+2]-last[i+2])
 }
 rows.push({t,energy,count,peak,change});last=data
 }return rows
 })
 save('motion.json',scan)
 await p.close()
 const q=await browser.newPage()
 const report=await q.evaluate(async({frames,keys,mids,ref,variants})=>{
 function sheet(w,h){let el=document.createElement('canvas');el.width=w*320;el.height=h*320;return el.getContext('2d',{willReadFrequently:true})}
 const pair=sheet(4,4),samples=sheet(4,2),g=sheet(1,1)
 const decode=async src=>{let im=new Image();im.src=src;await im.decode();return im}
 const orig=await decode(ref),ims=await Promise.all(frames.map(decode))
 function metrics(a,b){
 let stat={};for(const [key,d] of Object.entries({ref:a,actual:b})){
 let energy=0,warm=0,white=0,bright=0,lit=0,background=0,x0=320,x1=-1,y0=320,y1=-1
 for(let i=0;i<d.length;i+=4){
 let r=d[i],v=d[i+1],z=d[i+2],m=Math.max(r-9,v-16,z-32)
 background+=r===9&&v===16&&z===32&&d[i+3]===255
 energy+=m;warm+=r>v+10&&v>z&&r>80;white+=Math.min(r,v,z)>239;lit+=m>20
 if(m>100){bright++;const x=(i/4)%320,y=Math.floor(i/1280);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 }
 stat[key]={background,energy,warm,white,bright,lit,box:bright?[x0,y0,x1,y1]:null}
 }
 let sum=0,n=0,both=0
 for(let i=0;i<a.length;i+=4){
 const m=d=>Math.max(d[i]-9,d[i+1]-16,d[i+2]-32)
 if(m(a)>100&&m(b)>100)both++
 if(Math.max(m(a),m(b))>20){n++;for(let k=0;k<3;k++)sum+=Math.abs(a[i+k]-b[i+k])}
 }
 stat.iou=n?+(both/(stat.ref.bright+stat.actual.bright-both)).toFixed(4):null
 stat.activeMAE=n?+(sum/n/3).toFixed(3):null
 return stat
 }
 const read=(ctx,x=0,y=0)=>ctx.getImageData(x,y,320,320).data
 const rows=keys.map((t,i)=>{
 let x=i%2*640,y=(i>>1)*320
 pair.drawImage(orig,i%4*320,(i>>2)*320,320,320,x,y,320,320)
 pair.drawImage(ims[i],x+320,y)
 return {t,...metrics(read(pair,x,y),read(pair,x+320,y))}
 })
 const transformed=[]
 for(let i=0;i<7;i++){
 const x=i%4*320,y=(i>>2)*320;samples.drawImage(ims[8+i],x,y)
 if(i>=5){const [t,cx,cy,s]=variants[i-5];g.fillStyle='#091020';g.fillRect(0,0,320,320);g.drawImage(ims[keys.indexOf(t)],cx-160*s,cy-170*s,320*s,320*s)
 const actual=read(samples,x,y),idx=(cy*320+cx)*4
 transformed.push({t,center:[...actual.slice(idx,idx+4)],...metrics(read(g),actual)})}
 }
 return {rows,transformed,pair:pair.canvas.toDataURL(),samples:samples.canvas.toDataURL()}
 },{frames,keys,mids,variants,ref:'data:image/png;base64,'+fs.readFileSync('public/tide.png').toString('base64')})
 bin('pair.png',report.pair);bin('samples.png',report.samples);save('visual.json',{keys:report.rows,transforms:report.transformed})
 save('checks.json',log)
 } finally{await browser?.close();server.kill()}
}
(async()=>{for(const id of ids)await run(id)})().catch(e=>{console.log(e.message.split('\n')[0],e.stack.match(/test.cjs:\d+/g));process.exitCode=1})
