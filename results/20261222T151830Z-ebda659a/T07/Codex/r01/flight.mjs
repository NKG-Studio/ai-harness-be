const fields = ['tick','zone','stones','start','ms','miss','areaMs','drawMs','prepZone','prepMs','afterDrawMs']
const width=fields.length, radius=8, capacity=12
// Hot path writes into a fixed-size circular buffer. Copy only incident windows.
export function recorder(threshold=12) {
  const ring=new Float64Array((radius+1)*width)
  const clips=Array.from({length:capacity},()=>new Float64Array((2*radius+1)*width))
  const events=[]
  const out=window.diag={threshold,radius,capacity,fields,events,over:0,dropped:0}
  let active=null
  function append(t) {
    const i=t%(radius+1)*width
    const offset=active.count++*width
    for(let j=0;j<width;j++)active.rows[offset+j]=ring[i+j]
  }
  return {
    stage(t,z,n,start,miss,area,draw,prepZone,prep){
      let i=t%(radius+1)*width
      ring[i++]=t;ring[i++]=z;ring[i++]=n;ring[i++]=start;i++
      ring[i++]=+miss;ring[i++]=area;ring[i++]=draw;ring[i++]=prepZone;ring[i]=prep
    },
    finish(t,ms){
      const i=t%(radius+1)*width
      ring[i+4]=ms
      ring[i+10]=ms-ring[i+6]-ring[i+7]-ring[i+9]
      for(let j=events.length-1;j>=0 && t<=events[j].trigger+radius;j--){active=events[j];append(t)}
      if(ms<threshold)return
      out.over++
      if(events.length===capacity){out.dropped++;return}
      // Neighboring incidents can overlap. Complete all pending windows on each interval.
      active={trigger:t,count:0,rows:clips[events.length]}
      events.push(active)
      for(let k=Math.max(0,t-radius);k<=t;k++)append(k)
    },
    export(){
      for(const e of events)e.rows=Array.from(e.rows.slice(0,e.count*width))
    }
  }
}
