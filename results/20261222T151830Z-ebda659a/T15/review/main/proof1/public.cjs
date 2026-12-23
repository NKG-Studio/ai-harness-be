const fs=require('fs'),{spawnSync}=require('child_process')
for(const id of ['Codex','OMP']){
 const cwd='work1/public-'+id
 fs.cpSync(id+'/r01',cwd,{recursive:true})
 fs.copyFileSync('public/tide.png',cwd+'/tide.png')
 const f=cwd+'/verify.cjs'
 fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace('./runtime/','../../runtime/'))
 const r=spawnSync(process.execPath,['verify.cjs'],{cwd,timeout:60000,encoding:'utf8'})
 const same=fs.readdirSync(id+'/r01').filter(x=>x.endsWith('.png')).map(x=>[x,fs.readFileSync(id+'/r01/'+x).equals(fs.readFileSync(cwd+'/'+x))])
 fs.writeFileSync('proof1/'+id+'-public.txt',r.stdout+'\nstatus '+r.status+'\nPNG byte identity '+JSON.stringify(same))
 console.log(id,r.status,same)
}
