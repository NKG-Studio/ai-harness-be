import fs from 'node:fs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const id=process.argv[2], cwd=id+'-copy'
const file=id==='Codex'?'browser.check.mjs':'browser-check.mjs'
const out={id,node:process.version}
for(const name of ['save.json','old.test.mjs']){
  assert.deepEqual(fs.readFileSync(cwd+'/'+name),fs.readFileSync('public/'+name))
  out[name]='identical to public'
}
const script=fs.readFileSync(id+'/r01/'+file,'utf8')
fs.writeFileSync(cwd+'/'+file,script.replace("'./runtime/","'../runtime/"))
for(const args of [id==='Codex'?['--test']:['--test','old.test.mjs','inventory.test.mjs'],id==='Codex'?[file,'--preview']:[file,'--shots']]){
 const res=spawnSync(process.execPath,args,{cwd,encoding:'utf8',timeout:45000})
 out[args.join(' ')]={exit:res.status,log:(res.stdout+res.stderr).replaceAll(process.cwd()+'\\','').replaceAll(process.cwd().replaceAll('\\','/')+'/','')}
 console.log(id,args,res.status,out[args.join(' ')].log.slice(-300))
}
for (const name of ['preview','desktop','mobile']) if(fs.existsSync(cwd+'/'+name+'.png')) fs.copyFileSync(cwd+'/'+name+'.png','proof1/'+id+'-'+name+'.png')
fs.writeFileSync('proof1/'+id+'-regression.json',JSON.stringify(out,null,2))
