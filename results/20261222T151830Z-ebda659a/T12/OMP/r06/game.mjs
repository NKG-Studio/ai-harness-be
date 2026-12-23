import {Neighbors} from './neighbors.mjs'

export const W = 960, H = 540, HULL = 4, LIMIT = 1260, HZ = 60
export const STANDARD = {goal:20, repair:3, protection:102, spacing:32, contact:22}
export const SWARM = {goal:2000, repair:100, protection:180, spacing:12, contact:13}
const CATCH_RADIUS = 12
export const REPAIR_DISTANCE = 100
const STEP = 210 / HZ
const EPS = 1e-7
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const cross = (x, y, u, v) => x * v - y * u

// Parameter on a -> b. A shared departure point isn't a new crossing.
function intersection(a, b, c, d) {
  const x = b.x - a.x, y = b.y - a.y
  const u = d.x - c.x, v = d.y - c.y
  const i = c.x - a.x, j = c.y - a.y
  const det = cross(x, y, u, v)
  if (Math.abs(det) < EPS) {
    if (Math.abs(cross(i, j, x, y)) > EPS) return Infinity
    const t = Math.min(i*x + j*y, (i+u)*x + (j+v)*y) / (x*x + y*y)
    return t > EPS && t <= 1 + EPS ? Math.min(1, t) : Infinity
  }
  const t = cross(i, j, u, v) / det, s = cross(i, j, x, y) / det
  return t > EPS && t <= 1 + EPS && s >= -EPS && s <= 1 + EPS ? Math.min(1, t) : Infinity
}

// Even-odd rule, using the fish's centre. Points on the net are not inside.
export function inside(poly, p) {
  let odd = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j], b = poly[i]
    const side = cross(b.x-a.x, b.y-a.y, p.x-a.x, p.y-a.y)
    if (Math.abs(side) < EPS && (p.x-a.x)*(p.x-b.x) <= EPS && (p.y-a.y)*(p.y-b.y) <= EPS) return false
    if ((a.y > p.y) !== (b.y > p.y) && (side > 0) === (b.y > a.y)) odd = !odd
  }
  return odd
}

export class Trail {
  constructor(x, y) {
    this.points = [{x, y, distance: 0}]
  }
  get head() { return this.points.at(-1) }
  get length() { return this.head.distance - this.points[0].distance }

  move(x, y) {
    const path = this.points
    const a = this.head, b = {x, y}
    const dx = x - a.x, dy = y - a.y, len = Math.hypot(dx, dy)
    if (len < EPS) return null
    const prev = path.at(-2)
    const straight = prev && Math.abs(cross(dx, dy, a.x-prev.x, a.y-prev.y)) < EPS
    // Retracing erases the most recent stroke, including across a corner.
    if (straight && dx*(a.x-prev.x) + dy*(a.y-prev.y) < 0) {
      path.pop()
      if (len >= a.distance - prev.distance - EPS) return this.move(x, y)
      path.push({x, y, distance:a.distance-len})
      return null
    }
    let first = Infinity, index = -1
    for (let i = path.length - 3; i >= 0; i--) {
      const t = intersection(a, b, path[i], path[i+1])
      if (t >= first) continue
      // The tail also moves during this step. Ignore a crossing if the
      // piece of line at the intersection has already expired.
      const along = Math.hypot(a.x+dx*t-path[i].x, a.y+dy*t-path[i].y)
      if (a.distance + t*len - path[i].distance - along > LIMIT+EPS) continue
      first = t; index = i
    }
    // A perpendicular pass just beyond the tail looks closed at boat scale.
    // Only bridge past the endpoint, never across a parallel return stroke.
    if (index < 0 && path.length>=3 && this.length+len<=LIMIT) {
      const tail=path[0], ux=path[1].x-tail.x, uy=path[1].y-tail.y
      const den=cross(dx,dy,ux,uy)
      if (Math.abs(den)>EPS) {
        const t=cross(tail.x-a.x,tail.y-a.y,ux,uy)/den
        const vx=a.x+dx*t-tail.x, vy=a.y+dy*t-tail.y
        const gap2=vx*vx+vy*vy
        if (t>EPS && t<=1 && vx*ux+vy*uy<0 && gap2<=CATCH_RADIUS**2 && this.length+t*len+Math.sqrt(gap2)<=LIMIT) {
          first=t; index=0
        }
      }
    }
    if (index >= 0) {
      const cut = {x:a.x + first*dx, y:a.y + first*dy, distance:0}
      const loop = [cut, ...path.slice(index+1)]
      this.points = [cut]
      const rest = (1-first)*len
      if (rest > EPS) this.points.push({x, y, distance:rest})
      return loop
    }
    if (straight) path.pop()
    path.push({x, y, distance:a.distance+len})
    // Distance, not elapsed time: stopping never breaks a near-complete loop.
    const start = this.head.distance - LIMIT
    while (path.length > 1 && path[1].distance <= start) path.shift()
    if (path[0].distance < start) {
      const [p, q] = path, f = (start-p.distance) / (q.distance-p.distance)
      path[0] = {x:p.x+(q.x-p.x)*f, y:p.y+(q.y-p.y)*f, distance:start}
    }
    return null
  }
}

// Project along the current shoreline, following the next corner at the
// same inset. Once marked, the ambush never follows a change of direction.
const EDGE_RUN = 320, LEAD = 196, WARNING = 48, SURFACE = 180
function ahead(along, across, direction, extent, height) {
  const turn = Math.min(across, height-across)
  const room = Math.max(0, (direction>0 ? extent-along : along)-turn)
  return [along + direction*Math.min(room,LEAD),
    across + Math.sign(height/2-across)*Math.max(0,LEAD-room)]
}

export const LURE_RANGE = 260
const LURE_TIME = 4*HZ, LURE_RELOAD = 7*HZ

function reflect(p) { return {x:W-p.x,y:p.y} }

export class Dive {
  #neighbors
  constructor(random, rules=STANDARD) {
    this.rules=rules
    this.#neighbors=new Neighbors(rules.spacing)
    this.random = random
    this.state = 'ready'
    this.ticks = this.caught = this.shield = 0
    this.hull = HULL
    this.trail = new Trail(W/2, H/2)
    this.heading = 0
    this.moving = false
    this.events = []
    this.fish = []
    this.nextSpawn = 105
    this.edgeRun = 0
    this.lastRepair = null
    this.tactic = null
    this.lure = null
    this.reload = 0
    this.ambush = null
    this.spawned = 0
    for (const [x,y] of [[561,321],[611,361],[376,210],[147,157],[224,378],[799,336],[814,141]]) this.addFish(x,y)
  }
  get player() { return this.trail.head }

  addFish(x,y,armored = false) {
    const id = this.spawned++
    this.fish.push({x,y,id,armored,hp:armored ? 2 : 1, speed:27 + 10*this.random(),
      angle:Math.atan2(this.player.y-y, this.player.x-x), flash:0})
  }
  spawn() {
    const r = this.random() * 4, side = Math.floor(r), f = r-side
    let x = 20 + f*(W-40), y = 20 + f*(H-40)
    if (side < 2) x = side === 0 ? -20 : W+20
    else y = side === 2 ? -20 : H+20
    if (Math.hypot(x-this.player.x,y-this.player.y) < 195) { x = W-x; y = H-y }
    const armored = this.caught >= 5 && this.spawned % 3 === 0
    this.addFish(x,y,armored)
  }
  updateReef(x,y,dx,dy) {
    const mark = this.ambush
    if (mark && --mark.ticks === 0) {
      this.fish.push({x:mark.x, y:mark.y, id:-this.ticks, armored:true, hp:2,
        speed:30, angle:0, flash:0, diveAt:this.ticks+SURFACE})
      this.ambush = null
    }
    // Charge by actual travel parallel to a nearby shore. Neither stopping
    // nor changing direction resets a run. Crossing open water cools it.
    const sx = Math.min(x,W-x), sy = Math.min(y,H-y)
    const horizontal = Math.abs(dx)*clamp((140-sy)/56,0,1)
    const vertical = Math.abs(dy)*clamp((140-sx)/56,0,1)
    const cool = clamp((Math.min(sx,sy)-105)/45,0,1)
    // The school stays alert after surfacing. While a sentry is in the
    // water, cutting across a corner only sheds part of the disturbance.
    const alert = this.ambush || (this.edgeRun>0 && cool>0 && this.fish.some(f => f.diveAt))
    this.edgeRun = Math.max(0,this.edgeRun + Math.hypot(horizontal,vertical) - Math.hypot(dx,dy)*cool*(alert ? .22 : .65))
    if (this.edgeRun < EDGE_RUN) return
    this.edgeRun -= EDGE_RUN
    let px,py
    if (horizontal >= vertical) [px,py] = ahead(x,y,Math.sign(dx),W,H)
    else [py,px] = ahead(y,x,Math.sign(dy),H,W)
    this.ambush = {x:px,y:py,ticks:WARNING}
    this.events.push({type:'warning'})
  }
  get exposure() { return this.edgeRun/EDGE_RUN }
  get canChoose() {
    return this.state==='playing' && this.caught>=2 && !this.tactic
  }
  choose(tactic) {
    if (!this.canChoose || (tactic!=='lure' && tactic!=='mirror')) return false
    this.tactic=tactic
    return true
  }
  dropLure() {
    if (this.state!=='playing' || this.tactic!=='lure' || this.reload) return false
    const {x,y}=this.player
    this.lure={x,y,left:LURE_TIME}
    this.reload=LURE_RELOAD
    return true
  }
  close(loop) {
    // Both halves resolve on the same tick. Overlapping regions hit only once.
    const mirror=this.tactic==='mirror' ? loop.map(reflect) : null
    let count = 0, hit = 0, write = 0
    // Stable compaction keeps collision order, even on hundred-fish catches.
    // Only particle emitters are budgeted; damage and scoring visit every fish.
    for (const f of this.fish) {
      if (inside(loop,f) || (mirror && inside(mirror,f))) {
        hit++
        if (--f.hp===0) {
          count++
          if (count<=16) this.events.push({type:'burst', x:f.x, y:f.y, armored:f.armored})
          continue
        }
        f.flash=16
      }
      this.fish[write++]=f
    }
    this.fish.length=write
    const eligible = count >= this.rules.repair && this.hull < HULL
    const blocked = eligible && !this.canRepair(loop[0])
    const heal = eligible && !blocked
    if (heal) {
      this.hull++
      this.lastRepair={x:loop[0].x,y:loop[0].y}
    }
    this.caught += count
    this.events.push({type:'loop', loop, mirror, hit, count, heal, blocked})
    if (this.caught >= this.rules.goal) this.state = 'won'
  }
  canRepair(p) {
    const last=this.lastRepair
    return !last || (last.x-p.x)**2+(last.y-p.y)**2>=REPAIR_DISTANCE**2
  }
  step(mx, my) {
    if (this.state === 'ready' && (mx || my)) this.state = 'playing'
    if (this.state !== 'playing') return
    this.ticks++
    if (this.shield) this.shield--
    if (this.reload) this.reload--
    if (this.lure && --this.lure.left===0) this.lure=null
    const p = this.player
    const scale = STEP / Math.max(1,Math.hypot(mx,my))
    const x = clamp(p.x+mx*scale, 17, W-17), y = clamp(p.y+my*scale, 17, H-17)
    this.moving = Math.hypot(x-p.x,y-p.y) > EPS
    if (this.moving) {
      this.heading = Math.atan2(y-p.y,x-p.x)
      const loop = this.trail.move(x,y)
      if (loop) this.close(loop)
      if (this.state === 'won') return
    }
    this.updateReef(x,y,x-p.x,y-p.y)
    for (let i=this.fish.length-1; i>=0; i--) {
      if (this.fish[i].diveAt === this.ticks) this.fish.splice(i,1)
    }
    if (this.ticks >= this.nextSpawn) {
      if (this.fish.length < 22) this.spawn()
      this.nextSpawn += Math.max(50, 98 - 2*this.caught - Math.floor(this.ticks/300))
    }
    const boost = Math.min(19, this.caught*(13/this.rules.goal) + this.ticks/420)
    this.#neighbors.begin(this.fish.length)
    for (let i=0; i<this.fish.length; i++) {
      const f = this.fish[i]
      if (f.flash) f.flash--
      const lure = this.lure && !f.diveAt && Math.hypot(f.x-this.lure.x,f.y-this.lure.y)<=LURE_RANGE
      const dx = (lure ? this.lure.x:x)-f.x, dy = (lure ? this.lure.y:y)-f.y, d = Math.hypot(dx,dy)
      f.angle = Math.atan2(dy,dx)
      if (d > 0) {
        const move = Math.min(d, (f.speed + boost)/HZ)
        f.x += dx/d*move; f.y += dy/d*move
      }
      this.#neighbors.separate(this.fish,i)
    }
    if (this.shield) return
    for (const f of this.fish) {
      const range=f.diveAt ? 22 : this.rules.contact
      if ((x-f.x)**2+(y-f.y)**2 > range*range) continue
      this.shield = this.rules.protection
      this.hull--
      const contact = this.lure ? Math.atan2(y-f.y,x-f.x) : f.angle
      f.x -= 38*Math.cos(contact); f.y -= 38*Math.sin(contact)
      this.events.push({type:'hurt', x,y})
      if (!this.hull) this.state = 'lost'
      break
    }
  }
}
