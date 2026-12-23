import assert from 'node:assert/strict'
import {initial,step,extend,inside,activate,choose,DT,returnHint} from './game.mjs'
import {populate} from './swarm.mjs'

const path=[{x:300,y:160},{x:300,y:340},{x:140,y:340},{x:140,y:80},{x:300,y:80}]
const poly=extend(path,{x:300,y:161})
assert.deepEqual(poly[0],{x:300,y:160})
assert(inside({x:210,y:250},poly))
assert.deepEqual(path,[{x:300,y:160},{x:300,y:161}])

// Phantoms in the warning phase are neither dangerous nor a source of rewards.
{
  const g=initial()
  g.enemies=[{x:450,y:210,speed:0,age:-1}]
  for(let i=0;i<52;i++)step(g,0,1,()=>0)
  assert.equal(g.score,0)
  assert.equal(g.enemies.length,1)
  assert.equal(g.effects.at(-1).type,'loop')
  assert.equal(g.effects.at(-1).caught.length,0)
}

// Close-range cancel, autonomous return and timeout all use the same HUD state.
{
  const g=initial()
  for(let i=0;i<62;i++)step(g,0,1,()=>0)
  choose(g,'anchor')
  activate(g)
  assert.equal(returnHint(g),'撤销锚点')
  for(let i=0;i<25;i++)step(g,-1,0,()=>0)
  assert.equal(returnHint(g),'飞回锚点')
  activate(g)
  assert.equal(returnHint(g),'取消返航')
  activate(g)
  assert(!g.anchor && !g.returning)
}

let seed=42
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const g=populate(initial(),random)
function move(x,y,n){
  for(let i=0;i<n;i++){
    step(g,x,y,random)
    if(g.time<2.5)assert.equal(g.hp,4)
    assert.equal(g.enemies.length+g.score,3000)
  }
}
move(0,1,70)
assert.equal(g.score,389)
for(let i=0;i<12;i++){
  move(-1,0,29);move(0,-1,29);move(1,0,29);move(0,1,29)
}
assert.equal(g.phase,'lost')
assert(g.time<=10+5*DT)
console.log('Small-loop stress',g.phase,g.score,g.time,g.enemies.length)
console.log('Tail, warning, anchor and exploit tests passed')