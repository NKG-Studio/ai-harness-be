const {chromium}=require('../runtime/playwright-core'),fs=require('node:fs'),path=require('node:path')
;(async()=>{
const work=path.resolve('trial1')
const b=await chromium.launchPersistentContext(path.join(work,'gallery'),{channel:'chrome',headless:true,env:{...process.env,TEMP:work,TMP:work},args:['--disable-background-networking','--disable-sync','--host-resolver-rules=MAP * ~NOTFOUND']})
const p=await b.newPage()
try{
for(let [name,arr] of Object.entries({
early:['1-loop1','2-perimeter','3-menu','3-skill2','3-close3'],
mid:['4dense-first','5-skill1','5dense-first','5dense-four'],
intro:['6-start','6-loop1','6-loop4'],
battle:['6-skill1','6-skill2','6-close2','6-perimeter'],
dense:['6dense-crowd','6dense-first','6dense-four','6dense-finish'],
live:['6live-guided','6live-pause','6live-mirror','6live-drag'],
end:['6-idle','6-restart','6-win']
})){
const files=arr.flatMap(x=>['L'+x,'R'+x])
if(!files.every(f=>fs.existsSync('proof1/'+f+'.png')))continue
const img=await p.evaluate(async list=>{
 const c=document.createElement('canvas');c.width=1440;c.height=405*list.length/2
 const g=c.getContext('2d');g.imageSmoothingQuality='high'
 for(let [i,[name,data]] of list.entries()){
 const img=new Image();img.src='data:image/png;base64,'+data;await img.decode()
 const x=i%2*720,y=Math.floor(i/2)*405
 g.drawImage(img,x,y,720,405);g.fillStyle='white';g.font='13px monospace';g.fillText(name,x+5,y+15)
 }
 return c.toDataURL('image/jpeg',.91).split(',')[1]
},files.map(f=>[f,fs.readFileSync('proof1/'+f+'.png','base64')]))
fs.writeFileSync('proof1/'+name+'.jpg',Buffer.from(img,'base64'));console.log(name)
}
}finally{await b.close()}
})()
