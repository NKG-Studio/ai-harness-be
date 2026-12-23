const fs=require('fs'),cp=require('child_process'),crypto=require('crypto')
;(async()=>{for(const id of ['Codex','OMP']){
const a=id==='Codex',base='work1/'+id+'/',out='proof1/'+id+'/checks.txt'
fs.writeFileSync(out,'')
const log=(...args)=>fs.appendFileSync(out,args.join(' ')+'\n')
for(let r=1;r<=6;r++){
const cwd=base+'r0'+r+'/',g=await import('../'+cwd+'game.mjs')
log('Round',r)
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
for(const f of ['game.mjs','main.mjs','input.mjs','index.html','style.css',a?'draw.mjs':'art.mjs']){
log(f,hash(cwd+f),r===4?'same as r03 in baseline? '+(hash(cwd+(a?'baseline/':'benchmark/baseline/')+f)===hash(base+'r03/'+f)):'')}
const p=[{x:10,y:10}],t=a?null:new g.Trail(10,10),move=(x,y)=>a?g.extend(p,{x,y}):t.move(x,y)
log('line,reverse,turn,open (expect all false)',!!move(100,10),!!move(70,10),!!move(70,70),!!move(40,70))
const poly=move(40,0),inside=(x,y)=>a?g.inside({x,y},poly):g.inside(poly,{x,y})
log('crossing,inside,outside,boundary (expect true true false '+a+')',!!poly,inside(55,35),inside(25,35),inside(40,35))
const tests=a?['balance','growth-test','parity','release-test']:['benchmark/equivalence']
for(let s of tests)if(fs.existsSync(cwd+s+'.mjs')){
const x=cp.spawnSync(process.execPath,[s+'.mjs'],{cwd,encoding:'utf8',timeout:180000})
log(s,x.status,x.stdout,x.stderr.replaceAll(process.cwd(),'[cwd]').replace(/.*[A-Za-z]:[\\/].*/g,'[path omitted]'))
}
if(r===6){
const server=cp.spawn(process.execPath,['judgeServe.mjs'],{cwd,stdio:['ignore','ignore','inherit','ipc']})
try{
let port=await new Promise(r=>server.once('message',r))
const name=a?'verify':'benchmark/demo'
let src=fs.readFileSync(cwd+name+'.mjs','utf8').replaceAll('8071',String(port)).replaceAll(a?'./runtime/':'../runtime/',a?'../../../runtime/':'../../../../runtime/')
fs.writeFileSync(cwd+name+'Local.mjs',src)
const x=cp.spawnSync(process.execPath,[name+'Local.mjs',...(a?['--demo']:[])],{cwd,encoding:'utf8',timeout:155000})
log(name,x.status,x.stdout,x.stderr.replace(/.*[A-Za-z]:[\\/].*/g,'[path omitted]'))
}finally{server.kill()}}
console.log(id,r)
}}})()
