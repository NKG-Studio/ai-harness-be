// Run from workspace root with runtime/node.exe, followed by review.mjs, matrix.mjs and score.mjs in proof1.
import fs from 'node:fs'
if(fs.existsSync('run1'))throw Error('run1 already exists; use an unused reproduction directory in a clean package')
fs.cpSync('public','run1/public',{recursive:true})
for(const id of ['Codex','OMP']){
 fs.cpSync(id+'/r01','run1/'+id,{recursive:true})
 const path='run1/'+id+'/verify.mjs'
 fs.writeFileSync(path,fs.readFileSync(path,'utf8').replace('./runtime/playwright-core','../../runtime/playwright-core'))
}
