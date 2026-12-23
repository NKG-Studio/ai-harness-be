import {chromium} from '../runtime/playwright-core/index.mjs'
import fs from 'node:fs'
let b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']})
try{
let p=await b.newPage()
for(let id of process.argv.slice(2)){
let dir='proof1/'+id+'/',src='work1/'+id+'/',old=src+(id==='OMP'?'proof/':'')
let record=JSON.parse(fs.readFileSync(old+(id==='OMP'?'perf':'performance')+'.json'))
let stats=(record.measurements||[record.defaultView,record.strafeLeft]).map(r=>{let a=r.callbackWallIntervalsMs||r.frameIntervalsMs;return [a.length,a.length*1000/a.reduce((s,v)=>s+v),Math.max(...a)]})
let files=fs.readdirSync(old).filter(n=>n.endsWith('.jpg'))
fs.writeFileSync(dir+'submitted.json',JSON.stringify({files,stats}))
for(let [label,names,w,root] of [
 ['original',files.map(n=>n.slice(0,-4)),370,old],
 ['views',['start','public','path0','path1','path2','path3','sunset','late'],550,dir],
 ['motion',['bank','bankB','plants','plantsB','sky','skyB','edge','edge2'],530,dir],
 ['ui',['panel','max','fast','moved'],470,dir]]){
let data=await p.evaluate(async ({imgs,w})=>{
let c=document.createElement('canvas'),h=Math.round(w*9/16);c.width=w*2;c.height=(h+19)*Math.ceil(imgs.length/2)
let g=c.getContext('2d');g.font='15px sans-serif';g.fillStyle='white'
for(let [i,[name,str]] of imgs.entries()){
 let img=new Image();img.src='data:image/jpeg;base64,'+str;await img.decode()
 let x=i%2*w,y=Math.floor(i/2)*(h+19)
 g.drawImage(img,x,y,w,h);g.fillText(name+' '+img.width+'x'+img.height,x,y+h+15)
}
return c.toDataURL('image/jpeg',.93).split(',')[1]
},{imgs:names.map(n=>[n,fs.readFileSync(root+n+'.jpg','base64')]),w})
fs.writeFileSync(dir+label+'.jpg',Buffer.from(data,'base64'))
}
}
}finally{await b.close()}
