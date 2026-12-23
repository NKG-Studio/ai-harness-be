const fs=require('fs'),{chromium}=require('../runtime/playwright-core')
;(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--disable-gpu']})
try{
const p=await b.newPage()
for(const f of fs.readdirSync('proof1').filter(n=>n.endsWith('.webm'))){
const r=await p.evaluate(async src=>{
 const v=document.createElement('video'),c=document.createElement('canvas')
 c.width=1280;c.height=960;const g=c.getContext('2d')
 v.src=src;v.muted=true
 const t=[];let n=0
 function frame(now,m){
 t.push(Math.round(m.mediaTime*1000))
 if(n<12&&m.mediaTime>=n*.1+.035){g.drawImage(v,320*(n%4),320*(n>>2));n++}
 v.requestVideoFrameCallback(frame)
 }
 v.requestVideoFrameCallback(frame)
 const e=new Promise(r=>v.onended=r)
 await v.play();await e
 return {n,t,w:v.videoWidth,h:v.videoHeight,png:c.toDataURL()}
},'data:video/webm;base64,'+fs.readFileSync('proof1/'+f).toString('base64'))
const {png,...meta}=r
fs.writeFileSync('proof1/'+f+'.png',Buffer.from(png.split(',')[1],'base64'))
fs.writeFileSync('proof1/'+f+'.json',JSON.stringify(meta))
console.log(f,meta.n,meta.t.length,meta.t.at(-1))
}
}finally{await b.close()}
})()
