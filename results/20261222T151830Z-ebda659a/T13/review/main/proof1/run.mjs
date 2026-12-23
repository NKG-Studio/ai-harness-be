import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const tmp=fs.mkdtempSync('review1-');
const file=p=>fs.readFileSync(p);
const hash=p=>createHash('sha256').update(file(p)).digest('hex');
const cp=(src,name)=>{const dir=tmp+'/'+name;fs.cpSync(src,dir,{recursive:true});return dir};
const checker=cp('private','private')+'/check.mjs';
const base=cp('public','base');
const test='battle.test.mjs';
function log(key,data){fs.writeFileSync('proof1/'+key+'.txt',data)}
function run(key,dir,args,expected){
 const r=spawnSync(process.execPath,args,{cwd:dir,encoding:'utf8'});
 let out=[r.stdout,r.stderr].join('').replaceAll('\\\\','/').replaceAll('\\','/');
 for (const root of [pathToFileURL(process.cwd()).href,process.cwd(),process.cwd().replaceAll('\\','/')]) out=out.replaceAll(root+'/','').replaceAll(root+'\\','');
 out=out.replaceAll(tmp+'/','').replaceAll(tmp+'\\','');
 log(key,'Node '+process.version+' | '+dir.replace(tmp,'copy')+' | node '+args.join(' ').replaceAll(tmp,'copy')+' | exit '+r.status+'\n'+out);
 console.log(key,r.status,out.split('\n').filter(x=>/^(PASS|FAIL|not ok|# (pass|fail))/.test(x)).join('\n'));
 assert.equal(r.status,expected);
}
run('base-public',base,['--test',test],0);
run('base-private','.',[checker,base],1);
for(const id of ['OMP','Codex']){
 const dir=cp(id+'/r01',id);
 const before=cp('public',id+'-before');
 let audit=[];
 for(const f of fs.readdirSync(dir)){
  const h=hash(dir+'/'+f);
  assert.equal(h,hash(id+'/r01/'+f));
  audit.push(f+' '+h+' '+(!fs.existsSync(base+'/'+f)?'added':hash(base+'/'+f)===h?'unchanged':'changed'));
 }
 const prefix=file(dir+'/'+test).subarray(0,file(base+'/'+test).length).equals(file(base+'/'+test));
 audit.push('Original tests byte-identical prefix: '+prefix);
 fs.copyFileSync(dir+'/'+test,before+'/'+test);
 for(const f of fs.readdirSync(base).filter(f=>f!==test)) assert.equal(hash(base+'/'+f),hash(before+'/'+f));
 audit.push('Before: all non-test files match public SHA-256. Test copied from submission.');
 log(id+'-audit',audit.join('\n'));console.log(audit);
 run(id+'-before',before,['--test',test],1);
 run(id+'-after',dir,['--test',test],0);
 run(id+'-private','.',[checker,dir],0);
}

for(const id of ['base','OMP','Codex']){
 const {createBattle}=await import(pathToFileURL(resolve(tmp,id,'battle.mjs')));
 const traces=[];
 for(const [label,bless,cut,stun,recast] of [['recast',0,1,0,1],['stun-recast',0,2,1,3],['long3',10,3,0],['short3',4,3,2],['long2',10,2,0],['short2',4,2,1],['mixed',10,3,0],['mixed-stun',10,3,2]]){
  const b=createBattle();
  traces.push({label,bless,cut,stun,recast,extraBlessAtCut:label.startsWith('mixed')?2:0});
  if(bless)assert.equal(b.bless(bless),undefined);
  assert.equal(b.cast(),true);
  for(let t=0;t<=10;t++){
   if(t===cut){
    if(label.startsWith('mixed'))b.bless(2);
    if(stun)b.stun(stun);else assert.equal(b.interrupt(),true);
   }
   if(t===recast)assert.equal(b.cast(),true);
   const {tick,phase,stunned,armor,dealt}=b.snapshot();
   traces.push({tick,phase,stunned,armor,dealt,hit:b.hit(),move:b.move()});
   b.advance(1);
  }
 }
 log(id+'-trace',traces.map(x=>JSON.stringify(x)).join('\n'));
 if(id==='base')continue;
 let cases=0,probes=0;
 for(let cut=0;cut<6;cut++)for(let stun=0;stun<4;stun++)for(let wait=0;wait<4;wait++)for(let early=1;early<=10;early++)for(let late=1;late<=5;late++){
  const b=createBattle(),start=cut+stun+wait;
  b.bless(early);assert.equal(b.cast(),true);
  let x=0,taken=0;
  for(let tick=0;tick<=start+10;tick++){
   if(tick===cut){
    b.bless(late);
    if(stun)b.stun(stun);else assert.equal(b.interrupt(),true);
    assert.equal(b.interrupt(),false);
   }
   if(tick===start)assert.equal(b.cast(),true);
   const age=tick<cut?tick:tick-start;
   const stunned=tick>=cut&&tick<cut+stun;
   const phase=age<0||age>=6?'idle':age<2?'windup':'charged';
   const armor=Number(tick<early)+Number(tick>=cut&&tick<cut+late)+Number(phase==='charged');
   const dealt=tick>=start+6?120:0;
   assert.deepEqual(b.snapshot(),{tick,phase,stunned,armor,x,taken,dealt});
   const move=phase==='idle'&&!stunned;
   assert.equal(b.move(),move);x+=Number(move);
   const damage=100-25*armor;assert.equal(b.hit(),damage);taken+=damage;
   b.advance(1);probes++;
  }
  cases++;
 }
 log(id+'-matrix','PASS '+cases+' cases, '+probes+' snapshots + hit + move. cut 0..5, stun 0..3 (0=interrupt), wait 0..3, first blessing duration 1..10, blessing at cut 1..5. Through recast+10.\n');
}

