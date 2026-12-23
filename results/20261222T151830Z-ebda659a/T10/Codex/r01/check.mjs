import {chromium} from './runtime/playwright-core/index.mjs'
let b=await chromium.launch({channel:'chrome',args:['--enable-webgl']})
try{
let p=await b.newPage({viewport:{width:1920,height:1080}})
p.on('pageerror',e=>console.log(e))
p.on('console',e=>console.log(e.text().slice(-1600)))
await p.goto('http://127.0.0.1:8010')
await p.waitForFunction(()=>window.sceneInfo?.().clock>0,null,{timeout:6000})
console.log(await p.evaluate(()=>sceneInfo()))
if(process.argv.includes('ui')){await p.click('#menu');await p.screenshot({path:'ui.jpg',quality:92})}
for(let [name,o] of Object.entries({day:{hour:8.5},night:{hour:23},sunset:{camera:[-6.2,1.45,14.3],target:[0,2.1,0],hour:17.34,wind:.65},dawn:{camera:[8,1.65,-12],target:[0,2,0],hour:6.75,wind:.7},replay:{camera:[0,6,15],target:[0,0,0],hour:9,wind:1},side:{camera:[-9,2,9],target:[0,2,0],hour:15,wind:2},close:{camera:[1.4,1.55,5.4],target:[.45,2,0],hour:7,wind:1}})){
 if(!process.argv.includes(name)&&!process.argv.includes('all'))continue
 await p.evaluate(o=>window.replay(o),o)
 await p.waitForTimeout(320)
 await p.screenshot({path:name+'.jpg',quality:94})
}
}finally{await b.close()}
