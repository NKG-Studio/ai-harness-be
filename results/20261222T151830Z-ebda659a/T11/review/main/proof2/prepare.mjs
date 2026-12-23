// Run from workspace root with runtime/node.exe, followed by review.mjs, matrix.mjs and score.mjs in proof2.
import fs from 'node:fs'
if(fs.existsSync('run2'))throw Error('run2 already exists; use an unused reproduction directory in a clean package')
fs.cpSync('public','run2/public',{recursive:true})
for(const id of ['Codex','OMP']){
 fs.cpSync(id+'/r02','run2/'+id,{recursive:true})
 const path='run2/'+id+'/verify.mjs'
 fs.writeFileSync(path,fs.readFileSync(path,'utf8').replace('./runtime/playwright-core','../../runtime/playwright-core'))
}

const seq='run2/Codex/sequence.mjs'
fs.writeFileSync(seq,fs.readFileSync(seq,'utf8').replace('./runtime/playwright-core','../../runtime/playwright-core'))
