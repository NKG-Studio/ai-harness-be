// Fish have to separate in array order. A push can move BOTH participants
// across a cell boundary, so a snapshot or an unordered bucket walk is wrong.
// Each cell stores a bit per already-processed fish, in ascending index order.
const CELL = 64, SIDE = 32, MASK = SIDE-1
const cell = (x,y) => (Math.floor(x/CELL)&MASK) + (Math.floor(y/CELL)&MASK)*SIDE

function pushApart(f,g) {
  const u=f.x-g.x, v=f.y-g.y
  if (Math.abs(u)>32 || Math.abs(v)>32) return false
  const gap=Math.hypot(u,v)
  if (gap>=32 || gap===0) return false
  const force=(32-gap)*.12/gap
  f.x+=force*u; f.y+=force*v; g.x-=force*u; g.y-=force*v
  return true
}

export class Neighbors {
  constructor() {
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
    if (this.direct) {
      for(let j=0;j<i;j++) pushApart(f,fish[j])
      return
    }
    const {bits,words,cells}=this
    // Radius 32 fits two cells per axis. Hashing wraps out-of-bounds fish;
    // aliases only add candidates, never remove them. Narrow phase is exact.
    let origin=cell(f.x-32,f.y-32)
    let a=origin*words, b=((origin&MASK)===MASK?origin-MASK:origin+1)*words
    const stride=SIDE*words, end=bits.length
    let c=a+stride<end?a+stride:a+stride-end, d=b+stride<end?b+stride:b+stride-end
    for(let k=0;k*32<i;k++) {
      let candidates=bits[a+k]|bits[b+k]|bits[c+k]|bits[d+k]
      while (candidates) {
        const bit=candidates & -candidates
        candidates &= candidates-1
        const j=k*32+31-Math.clz32(bit), g=fish[j]
        if (!pushApart(f,g)) continue
        const next=cell(g.x,g.y)
        if (next!==cells[j]) {
          bits[cells[j]*words+k] &= ~bit
          bits[next*words+k] |= bit
          cells[j]=next
        }
        const moved=cell(f.x-32,f.y-32)
        if (moved===origin) continue
        origin=moved
        a=origin*words; b=((origin&MASK)===MASK?origin-MASK:origin+1)*words
        c=a+stride<end?a+stride:a+stride-end; d=b+stride<end?b+stride:b+stride-end
        // Continue after j in this same word, including newly reachable fish.
        candidates=(bits[a+k]|bits[b+k]|bits[c+k]|bits[d+k]) & ~(bit|(bit-1))
      }
    }
    cells[i]=cell(f.x,f.y)
    bits[cells[i]*words+(i>>>5)] |= 1<<(i&31)
  }
}
