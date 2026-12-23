// Fish have to separate in array order. A push can move BOTH participants
// across a cell boundary, so a snapshot or an unordered bucket walk is wrong.
// Each cell stores a bit per already-processed fish, in ascending index order.
const SIDE = 32, MASK = SIDE-1
const cell = (x,y,size) => (Math.floor(x/size)&MASK) + (Math.floor(y/size)&MASK)*SIDE

function pushApart(f,g,radius) {
  const u=f.x-g.x, v=f.y-g.y
  if (Math.abs(u)>radius || Math.abs(v)>radius) return false
  const gap=Math.hypot(u,v)
  if (gap>=radius || gap===0) return false
  const force=(radius-gap)*.12/gap
  f.x+=force*u; f.y+=force*v; g.x-=force*u; g.y-=force*v
  return true
}

export class Neighbors {
  constructor(radius) {
    this.radius=radius
    this.words=0
  }
  begin(count) {
    // For small schools a direct scan costs less than clearing the grid.
    this.direct=count<=64
    if (this.direct) return
    const size=Math.ceil(count/32)
    if (size>this.words) {
      this.words=size
      this.bits=new Uint32Array(SIDE*SIDE*size)
      this.cells=new Uint16Array(size*32)
    } else this.bits.fill(0)
  }
  separate(fish,i) {
    const f=fish[i]
    const radius=this.radius, size=2*radius
    if (this.direct) {
      for(let j=0;j<i;j++) pushApart(f,fish[j],radius)
      return
    }
    const {bits,words,cells}=this
    // One interaction diameter fits two cells per axis. Hashing wraps distant fish;
    // aliases only add candidates, never remove them. Narrow phase is exact.
    let origin=cell(f.x-radius,f.y-radius,size)
    let a=origin*words, b=((origin&MASK)===MASK?origin-MASK:origin+1)*words
    const stride=SIDE*words, end=bits.length
    let c=a+stride<end?a+stride:a+stride-end, d=b+stride<end?b+stride:b+stride-end
    for(let k=0;k*32<i;k++) {
      let candidates=bits[a+k]|bits[b+k]|bits[c+k]|bits[d+k]
      while (candidates) {
        const bit=candidates & -candidates
        candidates &= candidates-1
        const j=k*32+31-Math.clz32(bit), g=fish[j]
        if (!pushApart(f,g,radius)) continue
        const next=cell(g.x,g.y,size)
        if (next!==cells[j]) {
          bits[cells[j]*words+k] &= ~bit
          bits[next*words+k] |= bit
          cells[j]=next
        }
        const moved=cell(f.x-radius,f.y-radius,size)
        if (moved===origin) continue
        origin=moved
        a=origin*words; b=((origin&MASK)===MASK?origin-MASK:origin+1)*words
        c=a+stride<end?a+stride:a+stride-end; d=b+stride<end?b+stride:b+stride-end
        // Continue after j in this same word, including newly reachable fish.
        candidates=(bits[a+k]|bits[b+k]|bits[c+k]|bits[d+k]) & ~(bit|(bit-1))
      }
    }
    cells[i]=cell(f.x,f.y,size)
    bits[cells[i]*words+(i>>>5)] |= 1<<(i&31)
  }
}
