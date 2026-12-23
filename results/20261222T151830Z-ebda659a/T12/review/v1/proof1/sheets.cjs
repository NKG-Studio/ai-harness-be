const fs=require('node:fs'), {chromium}=require('../runtime/playwright-core')
;(async()=>{const b=await chromium.launch({channel:'chrome'}),p=await b.newPage({viewport:{width:1440,height:405}})
for(const [name,keys] of Object.entries({live:['-live-pause','-live-mirror','-live-drag','-live-finish'],early:['1-loop','2-corner','3-choose','4-net','5-style2'],normal:['6-start','6-turn','6-loop','6-repeat'],modes:['6-choose','6-style1','6-style2','6-style3','6-end'],dense:['6-dense','6-net','6-swarmEnd']})){
let imgs=keys.flatMap(k=>['L','R'].map(s=>'proof1/'+s+k+'.jpg'))
if(!fs.existsSync(imgs.at(-1)))continue
await p.setContent('<style>body{margin:0;display:grid;grid-template-columns:720px 720px;background:#222}img{width:720px;height:405px}</style>'+imgs.map(f=>fs.existsSync(f)?'<img src="data:image/jpeg;base64,'+fs.readFileSync(f,'base64')+'">':'<div></div>').join(''))
await p.screenshot({fullPage:true,path:'proof1/'+name+'.jpg',quality:94})}
await b.close()})()

