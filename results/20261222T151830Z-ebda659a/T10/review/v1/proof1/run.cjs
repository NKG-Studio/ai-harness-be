const {chromium}=require('../runtime/playwright-core'), fs=require('fs'),{spawn}=require('child_process'),path=require('path')
const cases=JSON.parse(fs.readFileSync('private/path.json'))
const full=[1920,1080], views=[['public',[0,6,15],9,1,...full],...cases.map((v,i)=>['path'+(i+1),...v]),...[[9,'day'],[17.6,'sunset'],[23,'night']].map(([h,n])=>[n,[4,3,14],h,1,...full,[0,1.8,0]]),['bank',[-2,.65,6.5],10,2,...full,[0,.9,1]]]
async function run(side,id,port){
 const dir='review1/'+side
 if(!fs.existsSync(dir))fs.cpSync(id+'/r01',dir,{recursive:true})
 const server=spawn(process.execPath,['server.mjs'],{cwd:dir,windowsHide:true,stdio:['ignore','pipe','ignore']})
 let b,log={side,id,errors:[],frames:{}}
 try{
 await new Promise((res,rej)=>{server.stdout.once('data',res);server.once('exit',()=>rej(Error('server')))})
 b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking','--no-first-run']})
 const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1})
 const origin='http://127.0.0.1:'+port
 await p.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort())
 p.on('pageerror',e=>log.errors.push(e.name))
 p.on('console',m=>{if(m.type()==='error')log.errors.push('console error')})
 await p.goto(origin)
 await p.waitForFunction(()=>window.lakeView||window.sceneInfo)
 log.gpu=await p.evaluate(()=>{const gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)})
 const state=()=>p.evaluate(()=>{let s=window.sceneInfo?.(),{camera,target,hour,wind}=s?s.state:lakeView.state,c=document.querySelector('canvas');return {camera,target,hour,wind,playing:s?s.playing:lakeView.state.playing,tick:s?s.clock:lakeView.state.tick,size:[c.width,c.height]}})
 const shot=async name=>{log.frames[name]=await state();await p.screenshot({path:'proof1/'+side+'-'+name+'.jpg',quality:95})}
 await p.waitForTimeout(500);await shot('home')
 await p.click(side==='left'?'#menu':'#toggle');await shot('panel')
 await p.keyboard.press('h')
 for(const [name,camera,hour,wind,width,height,target=[0,0,0]] of views){
 await p.setViewportSize({width,height})
 await p.evaluate(o=>{window.replay(o)},{camera,target,hour,wind})
 await p.waitForTimeout(400);await shot(name)
 if(['path3','bank'].includes(name)){await p.waitForTimeout(800);await shot(name+'B')}
 }
 await p.evaluate(()=>{window.replay({camera:[0,6,15],target:[0,0,0],hour:9,wind:1})})
 await p.keyboard.down('ShiftLeft');await p.keyboard.down('d');await p.waitForTimeout(440);await shot('move');await p.keyboard.up('d');await p.keyboard.up('ShiftLeft')
 await p.keyboard.press('Space');await p.waitForTimeout(400);log.resumed=await state()
 }finally{if(b)await b.close();server.kill();fs.writeFileSync('proof1/'+side+'.json',JSON.stringify(log,null,2));console.log(side,log.gpu,log.errors,Object.keys(log.frames))}
}
(async()=>{await run('left','Codex',8010);await run('right','OMP',8080)})().catch(e=>{console.log(e.name,e.message.split('\n')[0].slice(0,90));process.exitCode=1})
