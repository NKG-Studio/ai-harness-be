const fs=require('fs'),path=require('path'),{spawn}=require('child_process'),{chromium}=require('../runtime/playwright-core');
const save=(file,url)=>fs.writeFileSync('proof1/'+file,Buffer.from(url.split(',')[1],'base64'));
const keys=[0,120,280,440,560,720,960,1200],mid=[200,360,510,830,1080],args=[...keys,...mid].map(t=>[t]).concat([[440,120,140,.65],[720,190,145,.8]]);
const sets={},log={keys,mid,args},tmp=path.resolve('repro1');
process.env.TMP=process.env.TEMP=tmp;
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
try{
const warm=await b.newPage();await warm.evaluate(async()=>{const c=document.createElement('canvas');c.width=c.height=320;const r=new MediaRecorder(c.captureStream(30),{mimeType:'video/webm;codecs=vp8'});r.start();for(let i=0;i<25;i++){c.getContext('2d').fillRect(0,0,i,i);await new Promise(ok=>setTimeout(ok,35))}r.stop()});await warm.close();for(const [side,id] of [['left','Codex'],['right','OMP']]){
 const cwd='repro1/'+id;
 fs.mkdirSync(cwd,{recursive:true});
 for(const f of fs.readdirSync(id+'/r01'))if(/(\.js|\.html|\.css|server\.cjs)$/.test(f))fs.copyFileSync(id+'/r01/'+f,cwd+'/'+f);
 const srv=spawn(process.execPath,['server.cjs'],{cwd,windowsHide:true});
 try{
 await new Promise((ok,no)=>{srv.stdout.once('data',ok);srv.once('exit',()=>no(Error('server unavailable')))});
 const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
 let stats=log[side]={id,requests:[],errors:[]};
 await p.route('**/*',r=>{let u=new URL(r.request().url());if(u.origin!=='http://127.0.0.1:8080')return r.abort();stats.requests.push(u.pathname);return r.continue()});
 p.on('pageerror',e=>stats.errors.push(e.name));
 await p.goto('http://127.0.0.1:8080/');
 await p.waitForTimeout(1000); const out=await p.evaluate(async args=>{
 const c=document.querySelector('#effect'),d=id=>document.getElementById(id),t=d('time');
 d('loop').checked=false;
 const mirror=document.createElement('canvas');mirror.width=mirror.height=320;const g=mirror.getContext('2d',{willReadFrequently:true});const chunks=[],stream=mirror.captureStream(0),rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:8000000});
 rec.ondataavailable=e=>chunks.push(e.data);
 const stop=new Promise(ok=>rec.onstop=ok);
 renderAt(0);await new Promise(ok=>requestAnimationFrame(ok));rec.start();let next=0;(d('restart')||d('replay')).click();
 const samples=[];
 await new Promise(ok=>{function frame(){samples.push(+t.value);if(+t.value>=next||+t.value===1200){g.drawImage(c,0,0);stream.getVideoTracks()[0].requestFrame();next+=1000/30}if(+t.value===1200||samples.length>=240)ok();else requestAnimationFrame(frame)}requestAnimationFrame(frame)});
 await new Promise(ok=>setTimeout(ok,80));rec.stop();await stop;stream.getTracks().forEach(t=>t.stop());
 const video=await new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result);f.readAsDataURL(new Blob(chunks))});
 const snap=a=>{renderAt(...a);return c.toDataURL()};
 const frames=args.map(snap);
 const order=[14,1,6,3,12,2,13,0,5,4,10,7,9,8,11],repeat=order.every(i=>snap(args[i])===frames[i]);
 await new Promise(ok=>setTimeout(ok,100));
 const fixed=c.toDataURL()===frames[11];
 const rates=[];
 for(const rate of [.5,1,2]){
 if(d('speed')){d('speed').value=rate===.5?'.5':String(rate);d('speed').dispatchEvent(new Event('change'))}
 else document.querySelector('[data-rate="'+rate+'"]').click();
 renderAt(0);d('play').click();await new Promise(ok=>setTimeout(ok,250));(d('pause')||d('play')).click();
 const paused=+t.value,still=c.toDataURL();await new Promise(ok=>setTimeout(ok,65));rates.push({rate,localMsAfter250ms:paused,paused:still===c.toDataURL()});
 }
 t.value=560;t.dispatchEvent(new Event('input'));
 return {video,frames,checks:{canvas:[c.width,c.height],oneXLocalMs:samples,order,repeat,fixed,rates,seek560:c.toDataURL()===frames[4]}};
 },args);
 Object.assign(stats,out.checks);save(side+'.webm',out.video);sets[side]=out.frames;
 await p.screenshot({path:'proof1/'+side+'-ui.png'});await p.close();
 }finally{srv.kill();await new Promise(ok=>srv.exitCode!==null?ok():srv.once('exit',ok))}
}
const pg=await b.newPage();
const film=await pg.evaluate(async arr=>{
 const c=document.createElement('canvas');c.width=1280;c.height=1280;
 const ctx=c.getContext('2d');
 for(let i=0;i<2;i++){
 const v=document.createElement('video');v.muted=true;
 v.src=arr[i];await new Promise(ok=>v.onloadeddata=ok);
 const ts=[.06,.18,.31,.39,.47,.63,.86,1.07];
 let j=0;await new Promise(ok=>{function sample(now,{mediaTime}){if(mediaTime>=ts[j]){
 
 ctx.drawImage(v,(j%4)*320,(2*Math.floor(j/4)+i)*320); j++} if(j===ts.length)return ok();v.requestVideoFrameCallback(sample)}v.onended=ok;v.requestVideoFrameCallback(sample);v.play()}); } return c.toDataURL()
},['left','right'].map(s=>'data:video/webm;base64,'+fs.readFileSync('proof1/'+s+'.webm').toString('base64')));
save('playback.png',film);
const ref='data:image/png;base64,'+fs.readFileSync('public/tide.png').toString('base64');
const result=await pg.evaluate(async({sets,ref,keys})=>{
 const load=async src=>{let im=new Image;im.src=src;await im.decode();return im};
 const sheet=await load(ref),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});
 canvas.width=canvas.height=320;
 let rows=[],metrics=[];
 const px=()=>ctx.getImageData(0,0,320,320).data;
 function compare(a,b){
 let active=0,err=0,lit=0,white=0,changed=0,hi=0,union=0,inter=0,energy=0;
 const inc=(p,i)=>Math.max(p[i]-9,p[i+1]-16,p[i+2]-32);
 for(let i=0;i<b.length;i+=4){
 let v=inc(b,i),u=a?inc(a,i):0;
 energy+=v;if(v>0||b[i]!==9||b[i+1]!==16||b[i+2]!==32)changed++;
 if(v>100)lit++;if(b[i]>=235&&b[i+1]>=235&&b[i+2]>=235)white++;
 if(Math.max(v,u)>100)union++;if(Math.min(u,v)>100)inter++;
 if(a&&Math.max(v,u)>15){active++;for(let j=0;j<3;j++)err+=Math.abs(b[i+j]-a[i+j])}
 }
 return {changed,lit,white,energy,activeMAE:a&&active?+(err/(active*3)).toFixed(3):null,iou:a&&union?+(inter/union).toFixed(4):null};
 }
 for(let i=0;i<sets.left.length;i++){
 let row=[],m={},a=null;
 if(i<8){ctx.drawImage(sheet,-(i%4)*320,-Math.floor(i/4)*320);a=px();m.ref=compare(null,a);row.push(await load(canvas.toDataURL()))}
 for(let side of ['left','right']){let im=await load(sets[side][i]);row.push(im);ctx.drawImage(im,0,0);m[side]=compare(a,px())}
 rows.push(row);metrics.push(m);
 }
 function grid(indices){
 canvas.width=320*rows[indices[0]].length;canvas.height=320*indices.length;
 indices.forEach((i,y)=>rows[i].forEach((im,x)=>ctx.drawImage(im,320*x,320*y)));
 return canvas.toDataURL()
 }
 return {metrics,images:{charge:grid([1,2,3]),decay:grid([4,5,6]),ends:grid([0,7]),between:grid([8,9,10,11,12]),cast:grid([13,14])}};
},{sets,ref,keys});
for(let [k,v] of Object.entries(result.images))save(k+'.png',v);
log.layout='charge/decay/ends: reference, left, right. between/cast: left, right. rows chronological. metrics in args order. lit and IoU use max channel increase >100; activeMAE over union >15; white all channels >=235; energy sum of max channel increase.';
log.metrics=result.metrics;
fs.writeFileSync('proof1/results.json',JSON.stringify(log,null,2));
console.log('done')
}finally{await b.close()}
})().catch(e=>{console.log(e.name,e.message.split('\n')[0].replace(/([A-Za-z]:\\).*$/,'[path]'));process.exitCode=1})




