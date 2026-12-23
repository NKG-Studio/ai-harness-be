const fs=require('node:fs'),{spawnSync}=require('node:child_process'),hash=p=>require('node:crypto').createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const out=(file,s)=>fs.writeFileSync('proof1/'+file,s)
const files=['public','private','OMP','Codex'].flatMap(d=>fs.readdirSync(d,{recursive:true}).map(f=>d+'/'+f.replaceAll('\\','/')).filter(f=>fs.statSync(f).isFile()))
const snapshot=()=>files.map(path=>({path,bytes:fs.statSync(path).size,sha256:hash(path)}))
const initial=snapshot()
const work=fs.mkdtempSync('check14-')
for(const dir of ['public','private'])fs.cpSync(dir,work+'/'+dir,{recursive:true})
const same=()=>initial.filter(x=>/^(public|private)/.test(x.path)).every(x=>hash(work+'/'+x.path)===x.sha256)
if(!same())throw Error('copy mismatch')
const results={}
for(const [script,name] of [['public/demo.mjs','demo.txt'],['private/replay.mjs','replay.txt']]){
 const r=spawnSync(process.execPath,[script],{cwd:work,encoding:'utf8'})
 results[script]=r.status
 if(r.status!==0)throw Error('failed '+script)
 out(name,r.stdout)
}
out('inventory.json',JSON.stringify({version:process.version,work,initial,results,copyMatches:same(),originalsUnchanged:JSON.stringify(initial)===JSON.stringify(snapshot())},null,2))