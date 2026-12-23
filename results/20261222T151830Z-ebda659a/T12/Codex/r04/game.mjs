// A bit per enemy in each possible query cell keeps iteration in array order.
// A cell covers 12 units. If two centers are less than 36 units apart, their
// cell indices differ by at most 3 on either axis. Pad for updates at edges.
const SIZE=12, PAD=3, COLS=80+2*PAD, ROWS=45+2*PAD
const offsets=[]
for(let y=-PAD;y<=PAD;y++)for(let x=-PAD;x<=PAD;x++)offsets.push(y*COLS+x)

function cell(x,y){
  const col=Math.max(0,Math.min(79,(x/SIZE)|0))
  const row=Math.max(0,Math.min(44,(y/SIZE)|0))
  return col+PAD+(row+PAD)*COLS
}

class Neighborhood{
  constructor(){
    this.words=0
    this.bits=new Uint32Array(0)
  }
  toggle(key,index){
    const {words,bits}=this
    const bit=1<<(index&31), base=key*words+(index>>>5)
    for(let k=0;k<offsets.length;k++)bits[base+offsets[k]*words]^=bit
  }
  build(enemies){
    this.words=Math.ceil(enemies.length/32)
    const size=this.words*COLS*ROWS
    if(this.bits.length<size)this.bits=new Uint32Array(size)
    else this.bits.fill(0,0,size)
    for(let i=0;i<enemies.length;i++){
      const e=enemies[i]
      this.toggle(cell(e.x,e.y),i)
    }
  }
  move(i,oldX,oldY,e){
    const prev=cell(oldX,oldY), next=cell(e.x,e.y)
    if(prev!==next){
      this.toggle(prev,i)
      this.toggle(next,i)
    }
  }
  separate(e,enemies){
    const {bits,words}=this
    let x=e.x,y=e.y,base=cell(x,y)*words
    for(let word=0;word<words;word++){
      let mask=bits[base+word]
      while(mask){
        const low=mask&-mask
        mask^=low
        const other=enemies[word*32+31-Math.clz32(low)]
        if(other===e || other.age<0)continue
        const dx=x-other.x,dy=y-other.y
        if(dx*dx+dy*dy>1296)continue
        const gap=Math.hypot(dx,dy)||.01
        if(gap<36){
          x+=dx/gap*(36-gap)*.09
          y+=dy/gap*(36-gap)*.09
          // Each push changes the query. Pick up newly reachable indices in
          // this very word, without revisiting lower indices already swept.
          const next=cell(x,y)*words
          if(next!==base){
            base=next
            mask=bits[base+word]&(-low-low)
          }
        }
      }
    }
    e.x=x
    e.y=y
  }
}
const grid=new Neighborhood()
export const W=960, H=540, GOAL=18, LIFE=4, SPEED=235, DT=1/120
export const TRACK=1900, EXTENDED=3000, RADIUS=22
export const MILESTONES=[1,5,10], SIGNAL=315, LOCK=160, MIRROR=1100
const EPS=1e-7
const point=(x,y)=>({x,y})
const minus=(a,b)=>point(a.x-b.x,a.y-b.y)
const cross=(a,b)=>a.x*b.y-a.y*b.x
const dot=(a,b)=>a.x*b.x+a.y*b.y
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const mix=(a,b,t)=>point(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t)
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))

// Even-odd rule, with a hit on the boundary counted as enclosed.
export function inside(p,poly){
  let hit=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[j], b=poly[i]
    if(Math.abs(cross(minus(p,a),minus(b,a)))<EPS && dot(minus(p,a),minus(p,b))<=EPS) return true
    if((a.y>p.y)!=(b.y>p.y) && p.x<a.x+(p.y-a.y)*(b.x-a.x)/(b.y-a.y)) hit=!hit
  }
  return hit
}

// The ring sequence does not consume the enemy spawn RNG.
const rings=[point(365,275),point(589,203),point(455,327),point(345,205),point(608,317)]
export const capacity=g=>g.boosted?EXTENDED:TRACK
export function trackLength(path){
  let length=0
  for(let i=1;i<path.length;i++)length+=distance(path[i-1],path[i])
  return length
}
function trim(path,left){
  for(let i=path.length-1;i>0;i--){
    const d=distance(path[i-1],path[i])
    if(d>=left){
      path[i-1]=mix(path[i],path[i-1],left/d)
      path.splice(0,i-1)
      break
    }
    left-=d
  }
}

// Path includes the ship at its head. Reversing directly unwinds the last edge.
export function extend(path,end,limit=TRACK,returnAnchor=null){
  const a=path.at(-1), b=path.at(-2)
  const v=minus(end,a)
  if(distance(a,end)<EPS) return
  const straight=b && Math.abs(cross(v,minus(a,b)))<EPS
  if(straight && dot(v,minus(a,b))<0){
    if(distance(a,end)<distance(a,b)-EPS) path[path.length-1]=end
    else {
      path.pop()
      return extend(path,end,limit,returnAnchor)
    }
    return
  }
  // Find the first crossing along this movement, excluding its adjacent edge.
  let first=Infinity,index
  for(let i=path.length-3;i>=0;i--){
    const w=minus(path[i+1],path[i]), delta=minus(path[i],a)
    const den=cross(v,w)
    if(Math.abs(den)<EPS){
      // Guided flight ends exactly at its pin. When the pin is the tail,
      // returning along the first edge's extension has no transverse crossing.
      // Manual flight still waits for a crossing, preserving old replays.
      if(i===0 && returnAnchor && distance(returnAnchor,path[0])<EPS &&
          dot(v,w)>0 && Math.abs(cross(delta,v))<EPS){
        const t=dot(delta,v)/dot(v,v)
        if(t>EPS && t<=1+EPS && t<first){
          first=t
          index=i
        }
      }
      continue
    }
    const t=cross(delta,w)/den, u=cross(delta,v)/den
    if(t>EPS && t<=1+EPS && u>=-EPS && u<=1+EPS && t<first){
      first=t
      index=i
    }
  }
  if(index!==undefined){
    const q=mix(a,end,Math.min(1,first))
    const poly=[q,...path.slice(index+1)]
    // The oldest part may have expired during the last fraction of this step.
    if(trackLength(poly)+distance(a,q)>limit+EPS){
      if(straight) path.pop()
      path.push(end)
      trim(path,limit)
      return
    }
    // Consume the old track. Keep any movement after the exact crossing.
    path.length=0
    path.push(q)
    if(distance(end,q)>EPS) path.push(end)
    return poly
  }
  if(straight) path.pop()
  path.push(end)
  trim(path,limit)
}

// Purchases are computed from total kills, including multi-threshold loops.
export function points(g){
  return MILESTONES.filter(n=>g.score>=n).length-g.ranks.reduce((a,b)=>a+b,0)
}
export function learn(g,i){
  if(g.phase!=='planning'||points(g)<=0||!(g.ranks[i]<2))return false
  g.ranks[i]++
  return true
}
export function reflect(p,axis){
  return point(axis===1?p.x:W-p.x,axis===0?p.y:H-p.y)
}
export const mirrorLimit=g=>g.ranks[2]===2 && g.boosted?EXTENDED:MIRROR

// The anchor must still be on the live track after trimming or backtracking.
function onTrack(p,path){
  for(let i=1;i<path.length;i++){
    const a=path[i-1], b=path[i], v=minus(b,a)
    const t=clamp(dot(minus(p,a),v)/(dot(v,v)||1),0,1)
    if(distance(p,mix(a,b,t))<EPS)return true
  }
  return distance(p,path.at(-1))<EPS
}

export function activate(g,i){
  if(g.phase!=='running'||!g.ranks[i])return false
  if(i===0){
    if(g.beacon && g.ranks[0]===2){
      // Detonation only holds existing enemies. A later loop is still required.
      for(const e of g.enemies){
        if(e.age>=0 && distance(e,g.beacon)<=LOCK)e.frozenUntil=g.time+2.5
      }
      g.pulse={...g.beacon,at:g.time}
      g.beacon=null
    }else if(g.time>=g.readyAt){
      g.beacon={...g.ship,until:g.time+5}
      g.readyAt=g.time+8
    }else return false
  }else if(i===1){
    if(!g.anchor)g.anchor={...g.ship}
    else if(g.returning || distance(g.ship,g.anchor)<35){
      g.anchor=null
      g.returning=false
    }else g.returning=true
  }else{
    g.axis=(g.axis+1)%(g.ranks[2]===2?3:2)
  }
  return true
}

function enemy(x,y,speed){
  return {x,y,speed,age:0}
}

export function initial(){
  const path=[[703,344],[388,344],[304,260],[304,207],[382,129],[545,129],[615,199],[615,247]].map(([x,y])=>point(x,y))
  return {
    phase:'ready', ticks:0, time:0, hp:LIFE, score:0, shield:0, spawn:2.1, angle:Math.PI/2, moving:false,
    path, ship:path.at(-1), effects:[],
    ranks:[0,0,0], beacon:null, readyAt:0, pulse:null, anchor:null, returning:false, axis:0,
    ring:rings[0], boosted:false, pickupTime:-1,
    enemies:[enemy(453,234,39),enemy(138,157,43),enemy(198,403,45),enemy(762,106,42),enemy(825,368,44)]
  }
}

function spawn(g,random){
  let pos
  for(let i=0;i<16;i++){
    const edge=Math.floor(random()*4), t=random()
    pos=edge<2?point(24+t*(W-48),edge===0?24:H-24):point(edge===2?24:W-24,24+t*(H-48))
    if(distance(pos,g.ship)>255 && g.enemies.every(e=>distance(e,pos)>65)) break
  }
  if(distance(pos,g.ship)>220){
    const e=enemy(pos.x,pos.y,41+random()*15+Math.min(18,g.score))
    e.age=-0.55
    g.enemies.push(e)
  }
}

function close(g,poly){
  g.anchor=null
  g.returning=false
  const perimeter=trackLength(poly)+distance(poly.at(-1),poly[0])
  const echo=g.ranks[2] && perimeter<=mirrorLimit(g)+EPS ? poly.map(p=>reflect(p,g.axis)) : null
  if(g.boosted){
    // A charge pays for one loop, even when no enemies were inside.
    g.boosted=false
    do {
      g.ring=rings[(rings.indexOf(g.ring)+1)%rings.length]
    } while(distance(g.ring,g.ship)<110)
  }
  // A single union avoids double credit where the two loops overlap.
  const caught=[],survivors=[]
  for(const e of g.enemies){
    if(inside(e,poly)||(echo && inside(e,echo)))caught.push(e)
    else survivors.push(e)
  }
  g.enemies=survivors
  g.score+=caught.length
  const heal=caught.length>=4 && g.hp<LIFE
  if(heal) g.hp++
  g.effects.push({type:'loop',poly,echo,caught,heal,age:0,life:.85})
  if(g.score>=GOAL) g.phase='won'
}

export function step(g,dx,dy,random){
  const len=Math.hypot(dx,dy)
  if(g.phase==='ready' && len>EPS) g.phase='running'
  if(g.phase!=='running') return
  g.time=++g.ticks*DT
  g.shield=Math.max(0,g.shield-DT)
  g.effects=g.effects.filter(f=>(f.age+=DT)<f.life)
  if(g.beacon && g.time>=g.beacon.until)g.beacon=null
  if(g.pulse && g.time-g.pulse.at>.5)g.pulse=null
  const p=g.ship
  const insulated=g.returning && g.ranks[1]===2
  if(g.returning){
    // Fly every intermediate step with the same speed, collisions and budget.
    dx=(g.anchor.x-p.x)/(SPEED*DT)
    dy=(g.anchor.y-p.y)/(SPEED*DT)
  }
  const speed=SPEED*DT/Math.max(1,Math.hypot(dx,dy))
  const next=point(clamp(p.x+dx*speed,20,W-20),clamp(p.y+dy*speed,20,H-20))
  g.moving=distance(p,next)>EPS
  if(g.moving){
    g.angle=Math.atan2(next.y-p.y,next.x-p.x)
    if(!g.boosted){
      const v=minus(next,p)
      const t=clamp(dot(minus(g.ring,p),v)/dot(v,v),0,1)
      if(distance(mix(p,next,t),g.ring)<=RADIUS){
        g.boosted=true
        g.pickupTime=g.time
      }
    }
    const poly=extend(g.path,next,capacity(g),g.returning?g.anchor:null)
    g.ship=g.path.at(-1)
    if(poly) close(g,poly)
    else if(g.anchor && (!onTrack(g.anchor,g.path) || (g.returning && distance(g.ship,g.anchor)<EPS))){
      g.anchor=null
      g.returning=false
    }
    if(g.phase==='won') return
  }
  g.spawn-=DT
  if(g.spawn<=0 && g.enemies.length<12){
    spawn(g,random)
    g.spawn=Math.max(1.12,2.08-g.score*.055)
  }
  const indexed=g.enemies.length>=64
  if(indexed)grid.build(g.enemies)
  for(let i=0;i<g.enemies.length;i++){
    const e=g.enemies[i]
    const oldX=e.x,oldY=e.y
    e.age+=DT
    if(e.age<0) continue
    const target=g.beacon && distance(e,g.beacon)<=SIGNAL?g.beacon:g.ship
    const d=distance(e,target)||1
    const frozen=e.frozenUntil>g.time
    if(!frozen){
      e.x+=(target.x-e.x)*e.speed*DT/d
      e.y+=(target.y-e.y)*e.speed*DT/d
    }
    // Preserve the original sequential push order. Tiny groups skip the grid.
    if(indexed && !frozen)grid.separate(e,g.enemies)
    else if(!frozen)for(const other of g.enemies){
      if(other===e || other.age<0) continue
      const gap=distance(e,other)||.01
      if(gap<36){
        e.x+=(e.x-other.x)/gap*(36-gap)*.09
        e.y+=(e.y-other.y)/gap*(36-gap)*.09
      }
    }
    e.x=clamp(e.x,18,W-18)
    e.y=clamp(e.y,18,H-18)
    if(indexed)grid.move(i,oldX,oldY,e)
    if(!insulated && !g.shield && distance(e,g.ship)<22){
      g.hp--
      g.shield=1.8
      g.effects.push({type:'hurt',at:g.ship,age:0,life:.65})
      if(!g.hp) g.phase='lost'
    }
  }
}