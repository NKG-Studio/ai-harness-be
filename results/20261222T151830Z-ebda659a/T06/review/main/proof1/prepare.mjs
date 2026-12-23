import {cpSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
mkdirSync('trial',{recursive:true})
for(const key of ['Codex','OMP']){
 const cwd='trial/'+key
 cpSync(key+'/r01',cwd,{recursive:true})
 cpSync('private/check.mjs',cwd+'/check.mjs')
 let log=''
 for(const f of ['driver.mjs','README.md','package.json']){
  assert(readFileSync('public/'+f).equals(readFileSync(cwd+'/'+f)))
  log+=f+' identical to public\n'
 }
 for(const args of [['check.mjs'],...(key==='Codex'?[['verify.mjs','--full'],['bench.mjs','--report']]:[['verify.mjs']])]){
  log+='node '+args.join(' ')+'\n'+execFileSync(process.execPath,args,{cwd,encoding:'utf8'})+'exit=0\n'
  writeFileSync('proof1/'+key+'-tests.txt',log)
  console.log(key,args,'PASS')
 }
}
