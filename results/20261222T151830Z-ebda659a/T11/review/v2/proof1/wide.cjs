const {chromium}=require('../runtime/playwright-core'),fs=require('fs'),path=require('path')
;(async()=>{
const ctx=await chromium.launchPersistentContext(path.resolve('work1/sheet'),{channel:'chrome',headless:true,viewport:{width:1536,height:864}})
const p=ctx.pages()[0]
const round=process.argv[2]
await p.setContent('<style>body{margin:0}img{width:768px}</style>'+['start','final'].flatMap(step=>['L','R'].map(side=>'<img src="data:image/png;base64,'+fs.readFileSync('proof1/'+side+round+'-1920-mouse-'+step+'.png','base64')+'">')).join(''))
await p.screenshot({path:'proof1/wide'+round+'.png'})
await ctx.close()
})()
