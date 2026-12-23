import {chromium} from '../runtime/playwright-core/index.mjs'
import fs from 'node:fs'
const b=await chromium.launch({channel:'chrome'})
const page=await b.newPage({viewport:{width:1920,height:1080}})
let out={}
for(const phase of ['cold','warm']){
const paths=['private/route'+(phase==='cold'?0:1)+'.png',...['public','OMP_fixed','Codex_fixed'].map(k=>'proof1/'+k+'-'+phase+'.png')]
out[phase]=await page.evaluate(async files=>{
 const arrays=[]
 for(const src of files){
 const img=new Image();img.src=src;await img.decode()
 const c=document.createElement('canvas');c.width=960;c.height=540
 const ctx=c.getContext('2d');ctx.drawImage(img,-8,-85);arrays.push(ctx.getImageData(0,0,960,540).data)
 }
 function compare(a,b){
 let hist={},sum=0,sq=0,over5=0,over10=0,changed=0
 for(let i=0;i<a.length;i+=4){
 let m=0
 for(let j=0;j<3;j++){let d=Math.abs(a[i+j]-b[i+j]);sum+=d;sq+=d*d;m=Math.max(m,d)}
 hist[m]=(hist[m]||0)+1
 if(m)changed++
 if(m>5)over5++
 if(m>10)over10++
 }
 return {changed,over5,over10,meanAbsoluteRGB:sum/(960*540*3),rmsRGB:Math.sqrt(sq/(960*540*3)),maxChannelDeltaHistogram:hist}
 }
 return {OMP:{private:compare(arrays[0],arrays[2]),public:compare(arrays[1],arrays[2])},Codex:{private:compare(arrays[0],arrays[3]),public:compare(arrays[1],arrays[3])}}
},paths.map(f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64')))
}
await b.close()
fs.writeFileSync('proof1/screens.json',JSON.stringify(out,null,2))
console.log(out.cold.OMP.private,out.warm.Codex.private)