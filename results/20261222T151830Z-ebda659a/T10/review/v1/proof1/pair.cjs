const {chromium}=require('../runtime/playwright-core'),fs=require('fs');
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--disable-background-networking']})
const p=await b.newPage()
for(const name of Object.keys(require('./left.json').frames)){
 const imgs=['left','right'].map(s=>'data:image/jpeg;base64,'+fs.readFileSync('proof1/'+s+'-'+name+'.jpg').toString('base64'))
 const out=await p.evaluate(async imgs=>{
 const c=document.createElement('canvas');c.width=1600;c.height=450
 const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high'
 for(const [i,src] of imgs.entries()){const im=new Image();im.src=src;await im.decode();ctx.drawImage(im,800*i,0,800,450)}
 return c.toDataURL('image/jpeg',.96).split(',')[1]
 },imgs)
 fs.writeFileSync('proof1/pair-'+name+'.jpg',Buffer.from(out,'base64'))
}
await b.close()
})()
