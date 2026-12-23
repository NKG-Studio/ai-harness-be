import {chromium} from '../runtime/playwright-core/index.mjs'
import fs from 'node:fs'
import {spawnSync} from 'node:child_process'
import crypto from 'node:crypto'
import {serve as left} from '../work1/OMP/server.mjs'
import {serve as right} from '../work1/Codex/local.mjs'
import assert from 'node:assert/strict'
const root=process.cwd()
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
const read=f=>fs.readFileSync(f,'utf8')
for(const id of ['OMP','Codex']){
 const L=id==='OMP',dir=root+'/work1/'+id,save=(file,data)=>fs.writeFileSync(root+'/proof1/'+id+'-'+file,data)
 process.chdir(dir)
 const results={sceneMatches:hash('scene.mjs')===hash('../public/scene.mjs'),originalTerrainMatches:read(L?'generator.mjs':'original.mjs').replace(/export function cached\(id\) \{\s*return areas.has\(id\)\s*\}\s*/,'').split('export const hasArea')[0].trim()===read('../public/terrain.mjs').trim(),commands:{}}
 function run(file){
  const p=spawnSync(process.execPath,[file+'.mjs'],{encoding:'utf8',timeout:90000,windowsHide:true})
  results.commands[file]=p.status
  save(file+'.txt',(p.stdout+p.stderr).replaceAll(root,'.').replaceAll(root.replaceAll('\\','/'),'.'))
  console.log(id,file,p.status)
 }
 run(L?'report':'summary')
 if(!L)results.csvMatches=['summary','incidents'].map(f=>hash('results/'+f+'.csv')===hash('../../'+id+'/r01/results/'+f+'.csv'))
 run('verify')
 if(!L){run('keys');run('cost')}
 for(const f of (L?['verify.json','finish.png']:['pixels.json','keys.json','cost.json']))save(f,fs.readFileSync('results/'+f))
 const server=L?await left(0,'game'):(await right()).server,url='http://127.0.0.1:'+server.address().port
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
 await p.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort())
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{
  window.counts=[]
  const proto=CanvasRenderingContext2D.prototype
  for(const method of ['drawImage','arc','fillRect']){
   const fn=proto[method]
   proto[method]=function(...args){
    if(this.canvas===document.querySelector('canvas')){
     if(method==='drawImage')window.counts.push({stones:0,actors:0,other:0,arcs:[]})
     const row=window.counts.at(-1)
     if(method==='arc')row.arcs.push(args)
     if(method==='fillRect')row[args[2]===9&&args[3]===7?'stones':args[2]===12&&args[3]===12?'actors':'other']++
    }
    return fn.apply(this,args)
   }
  }
 })
 await p.goto(url)
 const wait=()=>p.waitForFunction(()=>!document.querySelector('button').disabled)
 const pos=async y=>p.waitForFunction(y=>window.counts.at(-1)?.arcs[0]?.[1]===y,y)
 await pos(270)
 await p.keyboard.down('ArrowUp');await pos(16);await p.keyboard.up('ArrowUp')
 await p.screenshot({path:root+'/proof1/'+id+'-up.png'})
 await p.keyboard.down('ArrowDown');await pos(524);await p.keyboard.up('ArrowDown')
 await p.screenshot({path:root+'/proof1/'+id+'-down.png'})
 await wait();await p.locator('button').click();await wait()
 const counts=await p.evaluate(()=>window.counts)
 assert.equal(counts.length,1680)
 results.frameErrors=[]
 for(const [i,c] of counts.entries()){
  const t=i%840,z=3-Math.abs(3-Math.floor(t/120))
  const [x,y,r]=c.arcs[0]
  if(c.stones!==70+z*40||c.actors!==16||c.other||c.arcs.length!==1||x!==32+896*(t%120)/120||r!==13||y<16||y>524||i>=840&&y!==270)results.frameErrors.push(i)
 }
 results.draws=counts.length
 results.y=[0,839,840,1679].map(i=>counts[i].arcs[0][1])
 results.extrema=[Math.min(...counts.map(c=>c.arcs[0][1])),Math.max(...counts.map(c=>c.arcs[0][1]))]
 results.errors=errors
 save('counts.json',JSON.stringify(counts))
 results.screens={}
 for(const phase of ['cold','warm']){
 const ref='../../private/route'+(phase==='cold'?0:1)+'.png'
 const base='../../proof1/public-'+phase+'.png',actual='../../proof1/'+id+'_fixed-'+phase+'.png'
 const images=[ref,base,actual].map(f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64'))
 results.screens[phase]=await p.evaluate(async images=>{
 const pixels=[]
 for(const src of images){
 const img=new Image();img.src=src;await img.decode()
 const c=document.createElement('canvas');c.width=img.width;c.height=img.height
 const ctx=c.getContext('2d');ctx.drawImage(img,0,0)
 pixels.push(ctx.getImageData(0,0,c.width,c.height).data)
 }
 const compare=(a,b)=>{
 let all=0,game=0,max=0
 for(let i=0;i<a.length;i+=4){
 const diff=Math.max(...[0,1,2,3].map(j=>Math.abs(a[i+j]-b[i+j])))
 if(!diff)continue
 all++; const x=i/4%1920,y=Math.floor(i/4/1920)
 if(x>=8&&x<968&&y>=85&&y<625){game++;max=Math.max(max,diff)}
 }
 return {all,game,maxGameDelta:max}
 }
 return {privateToPublic:compare(pixels[0],pixels[1]),privateToFixed:compare(pixels[0],pixels[2]),publicToFixed:compare(pixels[1],pixels[2])}
 },images)
 }
 }finally{await browser.close();server.close()}
 const regen=dir+'-rebake'
 fs.cpSync(dir,regen,{recursive:true,filter:f=>!['results','assets'].includes(f.split(/[\\/]/).at(-1))})
 process.chdir(regen);run('bake')
 results.rebaked=Object.fromEntries(fs.readdirSync(dir+'/assets').map(f=>[f,fs.existsSync('assets/'+f)&&hash('assets/'+f)===hash(dir+'/assets/'+f)]))
 save('regression.json',JSON.stringify(results,null,2))
 console.log(id,JSON.stringify(results))
 process.chdir(root)
}