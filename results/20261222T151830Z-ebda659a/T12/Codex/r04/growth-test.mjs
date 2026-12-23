import assert from 'node:assert/strict'
import {initial,learn,points,activate,step,DT,SPEED,reflect,LIFE} from './game.mjs'

// Controlled encounters with no incoming reinforcements.
const enemy=(x,y,speed=0)=>({x,y,age:1,speed})
const tick=(g,x=0,y=0)=>step(g,x,y,()=>.5)
function fly(g,x,y){
  const frames=Math.ceil(Math.hypot(x-g.ship.x,y-g.ship.y)/(SPEED*DT))
  for(let i=0;i<frames;i++)tick(g,(x-g.ship.x)/(SPEED*DT),(y-g.ship.y)/(SPEED*DT))
}
function scene(purchases=[],x=160,y=140){
  const g=initial()
  g.ship={x,y}
  g.path=[g.ship]
  g.spawn=Infinity
  g.enemies=[]
  g.phase='planning'
  g.score=[0,1,5,10][purchases.length]
  for(const i of purchases)assert(learn(g,i))
  assert.equal(points(g),0)
  assert(!learn(g,0))
  assert(!activate(g,0))
  g.phase='running'
  return g
}

{
  const g=initial()
  g.enemies=Array.from({length:10},(_,i)=>enemy(390+35*(i%5),180+85*Math.floor(i/5)))
  for(let i=0;i<52;i++)tick(g,0,1)
  assert.equal(g.score,10)
  assert.equal(points(g),3)
  assert(!learn(g,2))
  g.phase='planning'
  assert(learn(g,2) && learn(g,2))
  assert(!learn(g,2))
  assert.equal(points(g),1)
  assert(learn(g,1))
  assert.equal(points(g),0)
  assert.deepEqual(initial().ranks,[0,0,0])
}

// The decoy diverts a pursuer without causing damage. Stasis expires.
{
  const g=scene([0,0])
  const e=enemy(255,140,45)
  g.enemies=[e]
  assert(activate(g,0))
  fly(g,160,315)
  assert(e.x<225 && e.y===140)
  assert(activate(g,0))
  assert(!activate(g,0))
  const x=e.x
  for(let i=0;i<295;i++)tick(g)
  assert.equal(e.x,x)
  assert.equal(g.score,5)
  for(let i=0;i<10;i++)tick(g)
  assert(e.y>140)
  fly(g,325,315)
  fly(g,325,90)
  fly(g,125,90)
  assert.equal(g.score,5)
  fly(g,125,160);fly(g,190,160)
  assert.equal(g.score,6)
  while(g.time<8)tick(g)
  assert(activate(g,0))
}

// A diagonal return flies through each point, with contact protection only at rank II.
for(const rank of [1,2]){
  const g=scene(Array(rank).fill(1))
  const before=g.score
  g.enemies=[enemy(230,275),enemy(260,240),enemy(305,161)]
  assert(activate(g,1))
  fly(g,160,340)
  fly(g,360,340)
  assert(activate(g,1))
  const start=g.ship
  tick(g)
  assert(Math.abs(Math.hypot(g.ship.x-start.x,g.ship.y-start.y)-SPEED*DT)<1e-7)
  for(let i=0;i<140;i++)tick(g)
  assert.equal(g.score,before)
  for(let i=0;i<6;i++)tick(g)
  assert.equal(g.score,before+2)
  assert.equal(g.hp,rank===1?LIFE-1:LIFE)
  assert(!g.anchor && !g.returning)
}
{
  const g=scene([1])
  activate(g,1)
  fly(g,160,490)
  fly(g,920,490)
  fly(g,920,40)
  fly(g,400,40)
  assert(!g.anchor)
  assert.equal(g.score,1)
}

// Return along the continuation of the first edge, not a transverse hit.
{
  const g=scene([1],160,220)
  g.enemies=[enemy(240,215)]
  activate(g,1)
  fly(g,160,340);fly(g,360,340);fly(g,360,100);fly(g,160,100)
  assert.equal(g.score,1)
  activate(g,1)
  for(let i=0;i<62;i++)tick(g)
  assert.equal(g.score,2)
  assert(!g.returning)
}

// Mirror a rectangle onto one distant target. Reflected overlap counts once.
for(const axis of [0,1,2]){
  const g=scene([2,2])
  for(let i=0;i<axis;i++)activate(g,2)
  const target=reflect({x:225,y:210},axis)
  g.enemies=[enemy(225,210),enemy(target.x,target.y),enemy(500,100)]
  fly(g,300,140);fly(g,300,300);fly(g,160,300)
  assert.equal(g.score,5)
  fly(g,160,130)
  assert.equal(g.score,7)
  assert.equal(g.enemies.length,1)
}
{
  const g=scene([2],410,110)
  g.enemies=[enemy(480,180)]
  fly(g,550,110);fly(g,550,260);fly(g,410,260);fly(g,410,90)
  assert.equal(g.score,2)
}
for(const [rank,ring,expected] of [[1,true,0],[2,false,0],[2,true,1]]){
  const g=scene(Array(rank).fill(2),65,75)
  if(ring)g.ring={x:385,y:220}
  else g.ring={x:560,y:270}
  const before=g.score
  g.enemies=[enemy(750,235)]
  fly(g,385,75);fly(g,385,395);fly(g,65,395);fly(g,65,50)
  assert.equal(g.score,before+expected)
  assert(!g.boosted)
}

// Hybrid: one anchor-guided loop can catch both a local and a mirrored enemy.
{
  const g=scene([0,1,2])
  g.enemies=[enemy(230,275),enemy(730,275)]
  activate(g,0)
  activate(g,1)
  fly(g,160,340);fly(g,360,340)
  activate(g,1)
  for(let i=0;i<150;i++)tick(g)
  assert.equal(g.score,12)
}
console.log('Growth, decoy, return, mirror and hybrid checks passed')