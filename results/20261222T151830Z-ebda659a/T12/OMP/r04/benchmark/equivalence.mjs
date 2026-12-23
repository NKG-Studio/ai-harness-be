import assert from 'node:assert/strict'
import {Dive as Baseline} from './baseline/game.mjs'
import {Dive} from '../game.mjs'
import {start,commands,path} from './scenario.mjs'

// Same seeded input on both sides; no rounding or tolerance. Only the private
// search index is absent from the public state. Compare before draining events.
function compare(name,count,seed,segments,action=()=>{}) {
  const old=start(Baseline,seed,count), current=start(Dive,seed,count)
  const events={}, rows=[]
  for(const [dx,dy] of commands(segments)) {
    for(const g of [old,current]) {
      action(g)
      g.step(dx,dy)
    }
    const label=`${name} tick ${old.ticks}`
    const {random:r1,trail:t1,fish:f1,...state1}=old
    const {random:r2,trail:t2,fish:f2,...state2}=current
    assert.deepStrictEqual(state2,state1,label)
    assert.deepStrictEqual(t2.points,t1.points,label)
    assert.equal(f1.length,f2.length,label)
    for(let i=0;i<f1.length;i++) assert.deepStrictEqual(f2[i],f1[i],`${label} fish ${i}`)
    for(const event of old.events) {
      events[event.type]=(events[event.type]||0)+1
      if(event.type==='loop') rows.push([old.ticks,event.hit,event.count])
    }
    old.events.length=current.events.length=0
    if(old.state!=='playing') break
  }
  assert.equal(current.random(),old.random())
  const result={name,count,seed,ticks:old.ticks,enemies:old.fish.length,hull:old.hull,caught:old.caught,state:old.state,events,loops:rows}
  console.log(JSON.stringify(result))
  return result
}
const dense=compare('school',3000,42,path)
assert.equal(dense.state,'won');assert.equal(dense.ticks,240)
assert.equal(dense.enemies+dense.caught,3000)
const along=compare('shore',3000,7,[[0,-1,73],[1,0,133],[0,1,145]])
assert(along.events.warning && along.events.hurt)
const normal=compare('normal',7,42,Array(8).fill([[-1,0,55],[0,-1,65],[1,0,55],[0,1,65]]).flat())
assert.equal(normal.caught,22);assert.equal(normal.state,'won')
const first=[[1,0,51],[0,1,36],[-1,0,48],[0,-1,42]]
for(const slot of [0,1,2]) compare(['lure','mirror','net'][slot],7,42,first.concat([[1,0,51],[0,1,36],[-1,0,51],[0,-1,36],[1,-1,45]]),g=>{
  if(g.ticks===177){assert(g.upgrade(slot));g.use(slot)}
  if(g.ticks===363 && slot===2) assert(g.use(slot))
})
// Clumped fish, out-of-bounds coordinates, hash aliases, 32-bit boundaries,
// crossing a cell during repulsion and a growing school with a sentry.
for(const n of [64,65,96,257]) compare('cluster',n,19,[[1,1,40],[-1,0,80],[0,-1,30]],g=>{
  if(!g.ticks) for(const f of g.fish) {
    f.x=(f.id%7)*.2-32+(f.id%3===0?2048:0)
    f.y=32+(f.id%13)*.4
  }
})
