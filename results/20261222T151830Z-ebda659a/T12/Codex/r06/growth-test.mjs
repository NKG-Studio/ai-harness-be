import assert from 'node:assert/strict'
import {initial,choose,activate,step,DT,SPEED,reflect,LIFE} from './game.mjs'

// Controlled encounters with no incoming reinforcements.
const enemy=(x,y,speed=0)=>({x,y,age:1,speed})
const tick=(g,x=0,y=0)=>step(g,x,y,()=>.5)
function fly(g,x,y){
  const frames=Math.ceil(Math.hypot(x-g.ship.x,y-g.ship.y)/(SPEED*DT))
  for(let i=0;i<frames;i++)tick(g,(x-g.ship.x)/(SPEED*DT),(y-g.ship.y)/(SPEED*DT))
}
function scene(style,x=160,y=140){
  const g=initial()
  g.ship={x,y}
  g.path=[g.ship]
  g.spawn=Infinity
  g.enemies=[]
  g.phase='running'
  assert(!choose(g,style))
  g.score=1
  assert(choose(g,style))
  assert(!choose(g,'mirror'))
  return g
}

{
  const g=initial()
  g.enemies=Array.from({length:10},(_,i)=>enemy(390+35*(i%5),180+85*Math.floor(i/5)))
  for(let i=0;i<52;i++)tick(g,0,1)
  assert.equal(g.score,10)
  assert(choose(g,'lure'))
  assert(!choose(g,'anchor') && !choose(g,'mirror'))
  assert.equal(initial().style,null)
}

// Signal times out. Neither placing it nor waiting can kill.
{
  const g=scene('lure')
  const e=enemy(255,140,45)
  g.enemies=[e]
  assert(activate(g))
  fly(g,160,315)
  assert(e.x<225 && e.y===140)
  for(let i=0;i<720;i++)tick(g)
  assert(!g.beacon && g.lureSpent)
  assert(e.y>140)
  assert(!activate(g))
  fly(g,325,315);fly(g,325,90);fly(g,125,90)
  assert.equal(g.score,1)
  fly(g,125,160);fly(g,190,160)
  assert.equal(g.score,2)
  assert(!g.beacon && activate(g))
}

// A diagonal return flies through each point with normal contact damage.
{
  const g=scene('anchor')
  const before=g.score
  g.enemies=[enemy(230,275),enemy(260,240),enemy(305,161)]
  assert(activate(g))
  fly(g,160,340)
  fly(g,360,340)
  assert(activate(g))
  const start=g.ship
  tick(g)
  assert(Math.abs(Math.hypot(g.ship.x-start.x,g.ship.y-start.y)-SPEED*DT)<1e-7)
  for(let i=0;i<140;i++)tick(g)
  assert.equal(g.score,before)
  for(let i=0;i<6;i++)tick(g)
  assert.equal(g.score,before+2)
  assert.equal(g.hp,LIFE-1)
  assert(!g.anchor && !g.returning)
}
{
  const g=scene('anchor')
  activate(g)
  fly(g,160,490)
  fly(g,920,490)
  fly(g,920,40)
  fly(g,400,40)
  assert(!g.anchor)
  assert.equal(g.score,1)
}

// Return along the continuation of the first edge, not a transverse hit.
{
  const g=scene('anchor',160,220)
  g.enemies=[enemy(240,215)]
  activate(g)
  fly(g,160,340);fly(g,360,340);fly(g,360,100);fly(g,160,100)
  assert.equal(g.score,1)
  activate(g)
  for(let i=0;i<62;i++)tick(g)
  assert.equal(g.score,2)
  assert(!g.returning)
}

// Mirror a rectangle onto one distant target. Reflected overlap counts once.
for(const axis of [0,1]){
  const g=scene('mirror')
  for(let i=0;i<axis;i++)activate(g)
  const target=reflect({x:225,y:210},axis)
  g.enemies=[enemy(225,210),enemy(target.x,target.y),enemy(500,100)]
  fly(g,300,140);fly(g,300,300);fly(g,160,300)
  assert.equal(g.score,1)
  fly(g,160,130)
  assert.equal(g.score,3)
  assert.equal(g.enemies.length,1)
}
{
  const g=scene('mirror',410,110)
  g.enemies=[enemy(480,180)]
  fly(g,550,110);fly(g,550,260);fly(g,410,260);fly(g,410,90)
  assert.equal(g.score,2)
}
{
  const g=scene('mirror',65,75)
  g.enemies=[enemy(750,235)]
  fly(g,385,75);fly(g,385,395);fly(g,65,395);fly(g,65,50)
  assert.equal(g.score,1)
  assert.equal(g.enemies.length,1)
  assert(activate(g) && activate(g))
  assert.equal(g.axis,0)
}
console.log('One choice, lure, anchor and mirror passed')
