import assert from 'node:assert/strict'
import before from './balance-before.json' with {type:'json'}
import {DT, SPEED, initial, step, trackLength, extend, TRACK} from './game.mjs'

const seeds=[1,7,19,42,73,101,256,999,2026,65535]
function play(route,seed){
  const g=initial()
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  let maxKills=0, loops=0, full=false
  for(const [x,y] of route){
    const frames=Math.ceil(Math.hypot(x-g.ship.x,y-g.ship.y)/(SPEED*DT))
    for(let i=0;i<frames;i++){
      const before=g.score
      step(g,(x-g.ship.x)/(SPEED*DT),(y-g.ship.y)/(SPEED*DT),random)
      const length=trackLength(g.path)
      assert(length<=TRACK+1e-6)
      if(length>=TRACK-1e-6)full=true
      if(g.effects.some(f=>f.type==='loop' && !f.age))loops++
      maxKills=Math.max(maxKills,g.score-before)
      if(g.phase==='won'||g.phase==='lost')break
    }
    if(g.phase==='won'||g.phase==='lost')break
    assert(Math.hypot(x-g.ship.x,y-g.ship.y)<1e-5)
  }
  return {score:g.score,hp:g.hp,ticks:g.ticks,phase:g.phase,maxKills,loops,full}
}
const repeat=(points,n=4)=>Array.from({length:n},()=>points).flat()
function lap(inset,reverse=false){
  const [a,b]=reverse?[960-inset,inset]:[inset,960-inset]
  const y=540-inset
  return [[615,y],...repeat([[a,y],[a,inset],[b,inset],[b,y],[615,y]],3)]
}
function box(w,h,y){
  return [[615,y],...repeat([[615-w,y],[615-w,y-h],[615,y-h],[615,y]])]
}
const routes={
  clockwise:lap(20), reverse:lap(20,true), inset60:lap(60), inset120:lap(120,true),
  tutorial:[[615,367]],
  small:box(260,220,395),
  wall:box(385,275,520),
  regular:box(260*SPEED*DT,160*SPEED*DT,247+120*SPEED*DT),
  detour:[[615,440],[350,440],[350,285],[90,285],[90,80],[880,80],[880,470],[615,470],[615,420]]
}
const results={}
for(const [name,route] of Object.entries(routes)){
  const runs=results[name]=seeds.map(seed=>play(route,seed))
  const mean=k=>runs.reduce((s,r)=>s+r[k],0)/runs.length
  const oldScore=before[name].reduce((s,[kills])=>s+kills,0)/runs.length
  console.log(name,'wins',runs.filter(r=>r.phase==='won').length,'mean score',oldScore,'->',mean('score'),'hp',mean('hp'),'max burst',Math.max(...runs.map(r=>r.maxKills)))
  if(['clockwise','reverse','inset60','inset120','detour'].includes(name)){
    assert(runs.every(r=>r.score===1 && r.loops===1))
  }else if(name==='tutorial'){
    assert.deepEqual(runs.map(r=>[r.score,r.hp,r.ticks]),before[name],name)
  }else{
    // Collinear returns now seal at the live tail. These routes used to
    // travel further down that edge. Keep measuring the original routes.
    assert(runs.every(r=>r.loops>=2 && r.score>1))
    assert(mean('score')>=oldScore*.85)
  }
}
const extraLap=[...routes.regular,...routes.regular.slice(-4)]
const extraWins=seeds.filter(seed=>play(extraLap,seed).phase==='won')
console.log('Regular after five laps',extraWins)
assert(extraWins.length>=6)
assert(results.detour.every(r=>r.full || !r.hp))

// A near-miss cannot borrow the final movement step to close an expired loop.
function rectangle(width,limit){
  const path=[{x:0,y:0}]
  let loop
  for(const [x,y] of [[width,0],[width,350],[0,350],[0,1],[0,-1]]){
    loop=extend(path,{x,y},limit)
    assert(trackLength(path)<=limit+1e-6)
  }
  return loop
}
assert(rectangle(650,TRACK))
assert(!rectangle(650.25,TRACK))
assert(!rectangle(780,TRACK))
// Filling the track still allows a cut across the field back to a live segment.
const recovery=play([[615,520],[20,520],[20,20],[790,20],[790,410],[340,410],[340,20]],42)
assert(recovery.full)
assert.equal(recovery.loops,2)
assert(recovery.score>1)
console.log('Recovery and balance checks passed')
