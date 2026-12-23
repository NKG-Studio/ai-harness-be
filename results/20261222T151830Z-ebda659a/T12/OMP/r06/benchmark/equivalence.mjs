import assert from 'node:assert/strict'
import {Dive as Baseline} from './baseline/game.mjs'
import {Dive,STANDARD,SWARM,Trail,inside} from '../game.mjs'
import {Neighbors} from '../neighbors.mjs'
import {start,commands,path} from './scenario.mjs'

// Independent all-pairs reference for the two interaction diameters. Check
// both sides of the direct/grid switch and chains of pushes across cells.
for(const radius of [12,32]) for(const count of [64,65,96,257,3000]) {
  const index=new Neighbors(radius)
  const fish=Array.from({length:count},(_,i)=>({
    x:count===3000 ? i*311%960 : (i%7)*.2-32+(i%3===0?2048:0),
    y:count===3000 ? i*577%540 : 32+(i%13)*.4
  }))
  const expected=structuredClone(fish)
  for(let step=0;step<(count===3000?3:40);step++) {
    index.begin(count)
    for(let i=0;i<count;i++) {
      index.separate(fish,i)
      const f=expected[i]
      for(let j=0;j<i;j++) {
        const g=expected[j],u=f.x-g.x,v=f.y-g.y
        if(Math.abs(u)>radius || Math.abs(v)>radius) continue
        const d=Math.hypot(u,v)
        if(!d || d>=radius) continue
        const k=(radius-d)*.12/d
        f.x+=u*k;f.y+=v*k;g.x-=u*k;g.y-=v*k
      }
    }
    assert.deepEqual(fish,expected,`radius ${radius}, count ${count}, step ${step}`)
  }
}
console.log('grid matches all-pairs: 12/32, 64/65/96/257/3000')

// The ordinary rules still use the original motion, net and sentinel physics.
// Cross-check trajectories and outcomes where the new repair rule does not apply.
function compare(count,seed,moves,tactic) {
  const old=start(Baseline,seed,count), g=start(Dive,seed,count)
  for(const [dx,dy] of commands(moves)) {
    if(tactic && g.ticks===177) {
      assert(old.upgrade(tactic==='lure'?0:1));assert(g.choose(tactic))
      if(tactic==='lure') {assert(old.use(0));assert(g.dropLure())}
      assert(!g.choose('mirror'));assert(!g.dropLure())
    }
    old.step(dx,dy);g.step(dx,dy)
    assert.deepEqual(g.fish,old.fish)
    assert.deepEqual(g.trail.points,old.trail.points)
    for(const key of ['hull','caught','state','ticks','shield','heading','moving','ambush','edgeRun','nextSpawn','reload','spawned']) assert.deepEqual(g[key],old[key],key)
    const combat=events=>events.filter(e=>e.type!=='burst').map(({blocked,...e})=>e)
    assert.deepEqual(combat(g.events),combat(old.events))
    g.events.length=old.events.length=0
    if(g.state!=='playing') break
  }
  assert.equal(g.random(),old.random())
  return g
}
const first=[[1,0,51],[0,1,36],[-1,0,48],[0,-1,42]]
for(const t of ['lure','mirror']) compare(7,42,first.concat([[1,0,51],[0,1,36],[-1,0,51],[0,-1,36],[1,-1,45]]),t)
const dense=compare(3000,42,path)
assert.equal(dense.caught,224);assert.equal(dense.fish.length,2776)
const shore=compare(3000,7,[[0,-1,73],[1,0,133],[0,1,145]])
assert.equal(shore.state,'lost');assert(shore.fish.length>3000)
console.log('standard physics vs frozen version: lure, mirror, 3000 closure and shore OK')

for(const gap of [0,7,12,13]) {
  const line=new Trail(120,120)
  line.move(290,120);line.move(290,230);line.move(120-gap,230)
  const loop=line.move(120-gap,118)
  assert.equal(Boolean(loop),gap<=12)
  if(loop){assert(inside(loop,{x:140,y:180}));assert(!inside(loop,{x:160,y:120}))}
}
const line=new Trail(100,100)
line.move(220,100);assert(!line.move(100,100));assert.equal(line.length,0)
const repairs=start(Dive,42,7)
repairs.fish=[];repairs.hull=1
for(const [x,hull] of [[100,2],[100,2],[199,2],[200,3]]) {
  for(let j=1;j<=3;j++) repairs.addFish(x+10*j,120)
  repairs.close([{x,y:100},{x:x+50,y:100},{x:x+50,y:150},{x,y:150}])
  assert.equal(repairs.hull,hull);assert.equal(repairs.fish.length,0)
}
assert.equal(repairs.caught,12)
console.log('endpoint tolerance, boundary, retracing, relocation and score OK')

const square=n=>[[1,0,n],[0,1,n],[-1,0,n],[0,-1,n]]
function play(rules,moves,mirror,seed=42) {
  const game=start(Dive,seed,rules===SWARM?3000:7,rules)
  for(const [dx,dy] of commands(moves)) {
    if(mirror && game.canChoose) game.choose('mirror')
    game.step(dx,dy)
    if(game.state!=='playing') break
  }
  return game
}
const shift=[[1,0,30],...square(65),[-1,0,30],...square(65)]
const normal=play(STANDARD,Array(6).fill(shift).flat(),true)
assert.equal(normal.state,'won')
const scores=[1,2,3,4,5,6,7,42].map(seed=>play(STANDARD,Array(12).fill(square(70)).flat(),true,seed).caught)
console.log('fixed mirror squares',scores,'moving win',normal.caught,normal.ticks)
const small=play(SWARM,square(27),false)
assert.equal(small.state,'playing');assert(small.canChoose)
for(const mirror of [false,true]) {
  const game=play(SWARM,Array(6).fill(square(60)).flat(),mirror)
  console.log('swarm',mirror,game.state,game.ticks,game.caught,game.hull)
  assert.equal(game.state,'won');assert.equal(game.fish.length+game.caught,3000)
  assert(game.events.filter(e=>e.type==='loop').length>1)
}
