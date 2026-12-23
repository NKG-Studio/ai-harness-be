export const W = 960, H = 540, HULL = 4, GOAL = 20, LIMIT = 1260, HZ = 60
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

export class Dive {
  constructor(random) {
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
  close(loop) {
    let count = 0, hit = 0
    for (let i = this.fish.length-1; i >= 0; i--) {
      const f = this.fish[i]
      if (!inside(loop,f)) continue
      hit++
      f.flash = 16
      if (--f.hp === 0) {
        count++
        this.events.push({type:'burst', x:f.x, y:f.y, armored:f.armored})
        this.fish.splice(i,1)
      }
    }
    const heal = count >= 3 && this.hull < HULL
    if (heal) this.hull++
    this.caught += count
    this.events.push({type:'loop', loop, hit, count, heal})
    if (this.caught >= GOAL) this.state = 'won'
  }
  step(mx, my) {
    if (this.state === 'ready' && (mx || my)) this.state = 'playing'
    if (this.state !== 'playing') return
    this.ticks++
    if (this.shield) this.shield--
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
    if (this.ticks >= this.nextSpawn) {
      if (this.fish.length < 22) this.spawn()
      this.nextSpawn += Math.max(50, 98 - 2*this.caught - Math.floor(this.ticks/300))
    }
    const boost = Math.min(19, this.caught*.65 + this.ticks/420)
    for (let i=0; i<this.fish.length; i++) {
      const f = this.fish[i]
      if (f.flash) f.flash--
      const dx = x-f.x, dy = y-f.y, d = Math.hypot(dx,dy)
      f.angle = Math.atan2(dy,dx)
      if (d > 0) {
        const move = Math.min(d, (f.speed + boost)/HZ)
        f.x += dx/d*move; f.y += dy/d*move
      }
      // Soft separation leaves a school catchable but individual fish visible.
      for (let j=0; j<i; j++) {
        const g = this.fish[j], u = f.x-g.x, v = f.y-g.y
        if (Math.abs(u)>32 || Math.abs(v)>32) continue
        const gap = Math.hypot(u,v)
        if (gap < 32 && gap > 0) {
          const force = (32-gap)*.12/gap
          f.x += force*u; f.y += force*v; g.x -= force*u; g.y -= force*v
        }
      }
    }
    if (this.shield) return
    for (const f of this.fish) {
      if (Math.hypot(x-f.x,y-f.y) > 22) continue
      this.shield = 102
      this.hull--
      f.x -= 38*Math.cos(f.angle); f.y -= 38*Math.sin(f.angle)
      this.events.push({type:'hurt', x,y})
      if (!this.hull) this.state = 'lost'
      break
    }
  }
}
