import {chromium} from '../runtime/playwright-core/index.mjs'
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
for(let [id,port] of [['OMP',8080],['Codex',8010]]){
 const dir='proof1/'+id+'/',srv=spawn(process.execPath,['server.mjs'],{cwd:'work1/'+id,windowsHide:true})
 let b
 try{
 await once(srv.stdout,'data')
 b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']})
 const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
 await p.goto('http://127.0.0.1:'+port+'/')
 await p.waitForFunction(()=>window.lakeView?.state.tick>.5||window.sceneInfo?.().clock>.5)
 let result=await p.evaluate(()=>{
 let c=document.querySelector('canvas'),w=c.width,h=c.height,buf=document.createElement('canvas'),sheet=document.createElement('canvas')
 buf.width=w;buf.height=h;sheet.width=1040;sheet.height=4*308
 let g=buf.getContext('2d',{willReadFrequently:true}),s=sheet.getContext('2d'),rows=[]
 s.fillStyle='white';s.font='14px sans-serif'
 for(let [i,[a,b]] of [[5.999,6.001],[17.999,18.001],[9,15],[0,24]].entries()){
 let pixels=[]
 for(let [j,hour] of [a,b].entries()){
 replay({hour,camera:[0,4,12],target:[0,1.45,0],wind:0})
 g.drawImage(c,0,0);pixels.push(g.getImageData(0,0,w,h).data)
 s.drawImage(buf,j*520,i*308,520,292);s.fillText(hour+' h',j*520,i*308+305)
 }
 let sum=0,count=0,m=0
 for(let k=0;k<pixels[0].length;k+=4){
 let d=0;for(let n=0;n<3;n++)d+=Math.abs(pixels[0][k+n]-pixels[1][k+n])/3
 sum+=d;if(d>10)count++;m=Math.max(m,d)
 }
 rows.push({hours:[a,b],meanAbsRGB:sum/(w*h),fractionAbove10:count/(w*h),max:m})
 }
 return {rows,photo:sheet.toDataURL('image/jpeg',.95).split(',')[1]}
 })
 fs.writeFileSync(dir+'light.jpg',Buffer.from(result.photo,'base64'))
 fs.writeFileSync(dir+'light.json',JSON.stringify(result.rows,null,2));console.log(id,result.rows)
 }finally{if(b)await b.close();srv.kill()}
}
