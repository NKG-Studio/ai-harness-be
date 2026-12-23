// Compare common gameplay state against the original brute-force simulation.
// Swarm goals and protection now differ, so use regular rules for that
// cross-check and exercise the real swarm conditions separately in live.mjs.
import * as a from './baseline/game.mjs'
import * as b from './game.mjs'
import {scenario,suites} from './workload.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const results={}
const common=g=>({
  enemies:g.enemies, path:g.path, ship:g.ship, angle:g.angle, score:g.score,
  hp:g.hp, phase:g.phase, ticks:g.ticks, time:g.time, effects:g.effects,
  moving:g.moving, spawn:g.spawn, shield:g.shield
})
for(const [name,{warm,samples}] of Object.entries(suites)){
  const old=scenario(a,name), now=scenario(b,name)
  now.g.protection=1.8
  for(let i=0;i<warm+samples;i++){
    old.tick()
    now.tick()
    assert.deepEqual(common(now.g),common(old.g),name+' tick '+(i+1))
  }
  results[name]={checks:now.g.ticks,count:now.g.enemies.length}
  console.log(name,results[name])
}
for(const [name,n] of [['opening',50],['standard',890]]){
  const old=scenario(a,'field'),now=scenario(b,'field')
  let s0=42,s1=42
  const r0=()=>((s0=Math.imul(s0,1664525)+1013904223>>>0)/4294967296)
  const r1=()=>((s1=Math.imul(s1,1664525)+1013904223>>>0)/4294967296)
  const left=name==='opening'?old.g:a.initial()
  const right=name==='opening'?now.g:b.initial()
  if(name==='opening')right.protection=1.8
  for(let i=0;i<n;i++){
    const j=(i-120)%840
    const [x,y]=i<120?[0,1]:j<260?[-1,0]:j<420?[0,-1]:j<680?[1,0]:[0,1]
    a.step(left,x,y,r0)
    b.step(right,x,y,r1)
    assert.equal(s0,s1)
    if(i===49 && name==='opening'){
      // The old goal was reached before survivors moved. Compare hits by
      // their actual object records; the current game continues the tick.
      assert.equal(left.phase,'won')
      assert.equal(right.phase,'running')
      assert.deepEqual(left.effects,right.effects)
      assert.equal(left.score,right.score)
      assert.equal(left.enemies.length,right.enemies.length)
    }else if(i===889 && name==='standard'){
      // First head-on tail contact now seals at y=344 instead of passing through.
      assert.equal(left.score,1)
      assert.equal(right.score,6)
      assert(right.effects.some(f=>f.type==='loop'))
    }else assert.deepEqual(common(left),common(right),name+' tick '+(i+1))
  }
  results[name]={checks:right.ticks,count:right.enemies.length,score:right.score,phase:right.phase}
  console.log(name,results[name])
}
fs.mkdirSync('measurements',{recursive:true})
fs.writeFileSync('measurements/demo-parity.json',JSON.stringify(results,null,2)+'\n')