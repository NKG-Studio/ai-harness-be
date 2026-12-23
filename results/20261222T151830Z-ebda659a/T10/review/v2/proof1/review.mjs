import {chromium} from '../runtime/playwright-core/index.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const dir='compare1'
fs.mkdirSync(dir,{recursive:true})
process.env.TEMP=process.env.TMP=path.resolve(dir)
const route=JSON.parse(fs.readFileSync('private/path.json'))
const views=[['public',[0,6,15],9,1],...route.map((v,i)=>[['dawn','high','close','night'][i],...v]),['day',[0,3.5,15],9,1,1920,1080,[0,1.9,0]],['sunset',[-6,1.5,14],17.4,.7,1920,1080,[0,2,0]],['dark',[0,3.5,15],23,1,1920,1080,[0,1.9,0]],['water',[6,.55,6],11,3,1920,1080,[1,.6,1]]]
const run={}
const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking','--disable-sync','--no-first-run','--no-proxy-server','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
try{
for(const [side,id] of [['left','OMP'],['right','Codex']]){
 const cwd=dir+'/'+side
 if(!fs.existsSync(cwd))fs.cpSync(id+'/r01',cwd,{recursive:true})
 const server=spawn(process.execPath,['server.mjs'],{cwd,windowsHide:true})
 const info=run[side]={errors:[],views:{}}
 try{
 const url=String((await once(server.stdout,'data'))[0]).trim()
 if(!/^http:\/\/127\.0\.0\.1:\d+\/?$/.test(url))throw Error('url')
 const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
 await p.route('**/*',r=>new URL(r.request().url()).origin===new URL(url).origin?r.continue():r.abort())
 p.on('pageerror',e=>info.errors.push(e.message))
 p.on('console',e=>{if(e.type()==='error')info.errors.push(e.text())})
 await p.addInitScript(()=>{let s=1010;Math.random=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)})
 await p.goto(url)
 await p.waitForFunction(()=>window.lakeView||window.sceneInfo)
 const shot=name=>p.screenshot({path:'proof1/'+side+'-'+name+'.jpg',quality:94})
 const state=()=>p.evaluate(()=>{
 const x=window.sceneInfo?.(),{camera,target,hour,wind,playing,tick}=x?.state||window.lakeView.state
 const {width,height}=document.querySelector('canvas')
 return {camera,target,hour,wind,playing:playing??x.playing,animation:tick??x.clock,width,height}
 })
 await p.waitForTimeout(500)
 info.graphics=await p.evaluate(()=>{let gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})
 await shot('start')
 if(side==='left')await p.keyboard.press('p');else await p.click('#menu')
 await shot('panel')
 await p.keyboard.press('h')
 for(const [name,camera,hour,wind,width=1920,height=1080,target=[0,0,0]] of views){
 await p.setViewportSize({width,height})
 const input={camera,target,hour,wind}
 await p.evaluate(o=>{window.replay(o)},input)
 const before=await state()
 await p.waitForTimeout(350)
 await shot(name)
 if(['water','close'].includes(name)){await p.waitForTimeout(700);await shot(name+'2')}
 info.views[name]={input,before,after:await state()}
 }
 await p.keyboard.down('ShiftLeft');await p.keyboard.down('d');await p.waitForTimeout(360);await shot('move');await p.keyboard.up('d');await p.keyboard.up('ShiftLeft')
 info.moved=await state()
 await p.keyboard.press('Space');await p.waitForTimeout(500);info.resumed=await state()
 await p.close()
 console.log(side,info.graphics,info.errors.length)
 }finally{server.kill();fs.writeFileSync('proof1/results.json',JSON.stringify(run,null,2))}
}
const page=await b.newPage()
for(const name of ['start','panel',...views.map(v=>v[0]),'water2','close2','move']){
const pics=['left','right'].map(s=>fs.readFileSync('proof1/'+s+'-'+name+'.jpg','base64'))
const data=await page.evaluate(async pics=>{
const c=document.createElement('canvas');c.width=1600;c.height=450
for(const [i,src] of pics.entries()){const im=new Image();im.src='data:image/jpeg;base64,'+src;await im.decode();c.getContext('2d').drawImage(im,i*800,0,800,450)}
return c.toDataURL('image/jpeg',.95).split(',')[1]
},pics)
fs.writeFileSync('proof1/pair-'+name+'.jpg',Buffer.from(data,'base64'))
}
}finally{await b.close()}
