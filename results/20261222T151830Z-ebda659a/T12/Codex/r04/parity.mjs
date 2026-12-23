import * as a from './baseline/game.mjs'
import * as b from './game.mjs'
import {populate} from './swarm.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const read=name=>JSON.parse(fs.readFileSync('measurements/'+name+'.json'))
const reports=['before','after'].map(s=>[read(s+'-node'),read(s+'-chrome')])
const results={}
for(const name of ['field','cluster']){
  const [[n0,c0],[n1,c1]]=reports.map(pair=>pair.map(r=>r.cases[name]))
  assert.deepEqual(n0.states,n1.states)
  assert.equal(c0.state,c1.state)
  assert.deepEqual(c0.final,c1.final)
  assert.equal(c0.final.count,3000)
  results[name]={equalTickHashes:n0.states.length,chromeFinal:c1.state,chromeNodeAgree:c1.state===n1.states.at(-1)}
}
for(const [node,chrome] of reports){
  assert.deepEqual(node.info.hashes,chrome.info.hashes)
  for(const f of ['bench.mjs','workload.mjs','swarm.mjs'])assert.equal(node.info.hashes[f],reports[0][0].info.hashes[f])
}

// Compare the complete live objects, not only a score or a rounded checksum.
// Each initial enemy also has a unique ID, including those in g.effects.
function run(name,seed,count,cluster,ticks,configure,input){
  function init(api){
    let state=seed
    const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
    const g=api.initial()
    if(count===3000)populate(g,random,cluster)
    g.enemies.forEach((e,i)=>e.id=i)
    configure(g)
    return {api,g,random,getSeed:()=>state}
  }
  const left=init(a),right=init(b)
  let checks=0
  for(let i=0;i<ticks;i++){
    for(const {api,g,random} of [left,right]){
      const [x,y]=input(i,g,api)
      api.step(g,x,y,random)
    }
    assert.equal(left.getSeed(),right.getSeed())
    assert.deepStrictEqual(left.g,right.g,name+' tick '+(i+1))
    checks++
    if(['won','lost'].includes(left.g.phase))break
  }
  const {g}=right
  results[name]={checks,count:g.enemies.length,phase:g.phase,score:g.score,hp:g.hp,kills:g.effects.find(f=>f.type==='loop')?.caught.length||0}
  console.log(name,results[name])
}
run('opening',7,3000,false,55,()=>{},()=>[0,1])
assert.equal(results.opening.phase,'won')
assert.equal(results.opening.kills,3000-results.opening.count)
run('skills',2026,3000,true,78,g=>{
  g.ranks=[2,0,1];g.score=10
  for(const e of g.enemies)if(e.id%9===0)e.age=-(e.id%17+1)/120
},(i,g,api)=>{
  if(i===1 || i===11)api.activate(g,0)
  if(i===7)api.activate(g,2)
  return i<22?[1,0]:[0,1]
})
assert.equal(results.skills.phase,'won')
run('boundary',99,3000,false,14,g=>{
  for(const e of g.enemies){
    if(e.id%13===0)e.frozenUntil=.06
    if(e.id<100){e.x=18;e.y=18}
    else if(e.id<400){e.x=36*(1+e.id%24);e.y=36*(1+e.id%13)}
  }
},()=>[1,-1])
run('standard',42,5,false,3600,()=>{},i=>i<120?[0,1]:
  (i-120)%840<260?[-1,0]:(i-120)%840<420?[0,-1]:(i-120)%840<680?[1,0]:[0,1])
assert.equal(results.standard.phase,'won')
fs.writeFileSync('measurements/parity.json',JSON.stringify(results,null,2)+'\n')
console.log('Parity OK',results.field,results.cluster)