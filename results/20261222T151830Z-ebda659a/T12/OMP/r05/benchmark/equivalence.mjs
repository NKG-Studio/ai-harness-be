import assert from 'node:assert/strict'
import {Dive as Baseline} from './baseline/game.mjs'
import {Dive} from '../game.mjs'
import {start,commands,path} from './scenario.mjs'

// Express the frozen build's single first-tier choice in today's vocabulary.
// Fail if a replay actually used any of the removed mechanics.
function comparable(g) {
  const {random,trail,fish,...state}=g
  if(!(g instanceof Baseline)) return state
  const {levels,spent,axis,armed,net,...common}=state
  assert.equal(axis,'x');assert.equal(armed,false);assert.equal(net,null)
  assert.equal(levels[2],0);assert(spent<=1)
  common.tactic=levels[0]?'lure':levels[1]?'mirror':null
  if(common.lure) {
    const {moved,...lure}=common.lure
    assert.equal(moved,false)
    common.lure=lure
  }
  return common
}
function compare(name,count,seed,segments,action=()=>{}) {
  const old=start(Baseline,seed,count), current=start(Dive,seed,count)
  const events={}, rows=[]
  for(const [dx,dy] of commands(segments)) {
    for(const g of [old,current]) {
      action(g)
      g.step(dx,dy)
    }
    const label=`${name} tick ${old.ticks}`
    assert.deepStrictEqual(comparable(current),comparable(old),label)
    assert.deepStrictEqual(current.trail.points,old.trail.points,label)
    assert.equal(current.fish.length,old.fish.length,label)
    for(let i=0;i<old.fish.length;i++) assert.deepStrictEqual(current.fish[i],old.fish[i],`${label} fish ${i}`)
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
for(const tactic of ['lure','mirror']) compare(tactic,7,42,first.concat([[1,0,51],[0,1,36],[-1,0,51],[0,-1,36],[1,-1,45]]),g=>{
  if(g.ticks!==177) return
  if(g instanceof Baseline) {
    assert(g.upgrade(tactic==='lure'?0:1))
    if(tactic==='lure') assert(g.use(0))
  } else {
    assert(g.canChoose && g.choose(tactic))
    assert(!g.choose(tactic==='lure'?'mirror':'lure'))
    if(tactic==='lure') assert(g.dropLure())
    assert(!g.dropLure())
  }
})
// Clumped fish, out-of-bounds coordinates, hash aliases, 32-bit boundaries,
// crossing a cell during repulsion and a growing school with a sentry.
for(const n of [64,65,96,257]) compare('cluster',n,19,[[1,1,40],[-1,0,80],[0,-1,30]],g=>{
  if(!g.ticks) for(const f of g.fish) {
    f.x=(f.id%7)*.2-32+(f.id%3===0?2048:0)
    f.y=32+(f.id%13)*.4
  }
})
