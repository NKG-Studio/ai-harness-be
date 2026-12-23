import * as T from './three.module.js'
import { rock, tree } from './assets.mjs'

const {sin,cos,PI,exp,hypot,max,min,pow,abs,floor} = Math, tau=PI*2
export function randomStream(n) {
  return () => ((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
}
const rand=randomStream(1302), range=(a,b)=>a+(b-a)*rand(), pick=a=>a[floor(rand()*a.length)]
const clamp=x=>max(0,min(1,x)), smooth=x=>clamp(x)**2*(3-2*clamp(x))
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], mul=(c,k)=>[c[0]*k,c[1]*k,c[2]*k]
const mix=(a,b,t)=>add(mul(a,1-t),mul(b,t)), color=c=>[(c>>16)/255,((c>>8)&255)/255,(c&255)/255]
const circle=(x,y,z,r,a)=>[x+r*cos(a),y,z+r*sin(a)]

// World-space batches. Flex is the displacement at the tip, zero at the root.
class Batch {
  pos=[]; norm=[]; rgb=[]; data=[]; kind=0
  tri(a,b,c,ca,cb=ca,cc=ca,wa=0,wb=wa,wc=wa) {
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2]
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx, k=1/(hypot(x,y,z)||1)
    this.pos.push(...a,...b,...c);this.rgb.push(...ca,...cb,...cc)
    for(let j=0;j<3;j++)this.norm.push(x*k,y*k,z*k)
    this.data.push(wa,this.kind,wb,this.kind,wc,this.kind)
  }
  mesh(mat) {
    const g=new T.BufferGeometry()
    for(const [name,a,size] of [['position',this.pos,3],['normal',this.norm,3],['tint',this.rgb,3],['params',this.data,2]]) {
      g.setAttribute(name,new T.Float32BufferAttribute(a,size));a.length=0
    }
    return new T.Mesh(g,mat)
  }
}
function ground(x,z) {
  const a=Math.atan2(z,x), r=hypot(x*.94,z*1.1)+.34*sin(a*3+.5)+.18*cos(a*5)+.11*sin(a*9)+.07*sin(5*x+3*z)
  const hill=1.08*exp(-((x+1.65)**2+(z+.65)**2)*.215)+.49*exp(-((x-2.5)**2+(z+.8)**2)*.55)
  const y=.39*(5.05-r)-.35*max(0,3.4-r)+hill+.075*sin(2*x-z)*cos(z*2)+.045*cos(x*4+z*2)+.048*sin(x*6-z*5)-.18*exp(-((x-1.5)**2+(z-3)**2)*.48)
  return y-max(y-.32,0)*pierMask(x,z)
}
function pierMask(x,z) {
  const u=x-1.13,v=z-2.54
  return smooth((v+.55)*2.6)*smooth((1.02-abs(u*.966-v*.257))*2.8)
}
const mapSize=512, span=16, pixels=new Uint8Array(mapSize*mapSize*4)
const world=i=>span*((i+.5)/mapSize-.5)
// Height and contact shading are shared by the solid and water passes.
function bake(x,z,r,strength,wet=false) {
  const s=mapSize/span,u=mapSize/2+x*s,v=mapSize/2+z*s
  for(let j=max(0,floor(v-r*s));j<min(mapSize,v+r*s);j++) for(let i=max(0,floor(u-r*s));i<min(mapSize,u+r*s);i++) {
    const t=clamp(1-((world(i)-x)**2+(world(j)-z)**2)/(r*r)),k=4*(j*mapSize+i)
    pixels[k+1]*=1-strength*t*t
    if(wet)pixels[k+2]=max(pixels[k+2],255*t)
  }
}
const solids=new Batch(), grass=new Batch(), far=new Batch(), lamps=[]
function land() {
  for(let j=0;j<mapSize;j++)for(let i=0;i<mapSize;i++) {
    let k=4*(j*mapSize+i);pixels[k]=255*clamp(.5+ground(world(i),world(j))*.22);pixels[k+1]=pixels[k+3]=255
  }
  const n=112, grid=[]
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++) {
    const x=(i+range(-.34,.34))*12/n-6,z=(j+range(-.34,.34))*12/n-6
    grid.push([x,ground(x,z),z])
  }
  const tone=([x,y,z])=>mix(color(0xf0c385),mix(color(0x769736),color(0xb8c84b),.48+.25*cos(x*3+z)*sin(z*3)+.21*cos(z*2-x)),smooth((y-.07+.04*sin(x*5))/.32))
  solids.kind=1
  for(let j=0;j<n;j++)for(let i=0;i<n;i++) {
    const k=j*(n+1)+i,a=grid[k],b=grid[k+1],c=grid[k+n+1],d=grid[k+n+2]
    if(max(a[1],b[1],c[1],d[1])<-.12)continue
    solids.tri(a,c,b,tone(a),tone(c),tone(b));solids.tri(c,d,b,tone(c),tone(d),tone(b))
  }
  solids.kind=0
}
function pole(a,b,r,s,col,n=7,flex=0) {
  const up=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
  const u=new T.Vector3(abs(up.x)<.8?1:0,0,abs(up.x)<.8?0:1).cross(up).normalize(),v=up.clone().cross(u)
  const offset=i=>add(mul(u.toArray(),cos(i*tau/n)),mul(v.toArray(),sin(i*tau/n)))
  for(let i=0;i<n;i++) {
    const l=offset(i),h=offset(i+1),p=add(a,mul(l,r)),q=add(a,mul(h,r)),m=add(b,mul(l,s)),o=add(b,mul(h,s)),c=mul(col,range(.86,1.09))
    solids.tri(p,q,m,c,c,c,0,0,flex);solids.tri(q,o,m,c,c,c,0,flex,flex)
    if(s)solids.tri(m,o,b,col,col,col,flex)
  }
}
const stone=rock.getAttribute('position'), crown=new T.IcosahedronGeometry(1,1).getAttribute('position')
function lump(x,y,z,w,h,d,col,leaf=0) {
  const a=range(0,tau),ca=cos(a),sa=sin(a),src=leaf?crown:stone
  function vert(i) {
    const k=leaf?1:1.48,u=src.getX(i)*k,v=src.getZ(i)*k,t=src.getY(i)*k
    const r=1+(leaf?.098:.14)*sin(5*u+9*v+a+7*t)
    return [x+r*(w*u*ca-d*v*sa),y+h*(leaf?t*r:min(.72+.19*u,t*r)),z+r*(d*v*ca+w*u*sa)]
  }
  solids.kind=leaf?3:2
  for(let i=0;i<src.count;i+=3) {
    const p=vert(i),q=vert(i+1),m=vert(i+2),t=((p[1]+q[1]+m[1])/3-y)/h
    const c=mul(col,range(.94,1.05)*(1+(leaf?.22:.16)*t))
    solids.tri(p,q,m,c,c,c,leaf)
  }
  solids.kind=0
}
function boulder(x,z,r,h=range(.53,1)*r) {
  const y=ground(x,z)-.025, c=pick([0x84838a,0x73767f,0x666875,0x97928d,0x767981])
  lump(x,y,z,r,h,r*range(.69,1.1),color(c))
  bake(x,z,1.6*r,.76,y<h*.6)
}
function fir(x,z,h,w=h*range(.155,.207)) {
  const y=ground(x,z)-.12, trunk=color(0x613b2a),phase=range(0,tau), lean=range(-.055,.055)*h
  pole([x,y,z],[x+lean,y+h*.97,z],h*.033,.014,trunk)
  bake(x,z,w*1.9,.65)
  const col=color(pick([0x24634c,0x206055,0x316f52,0x2d6546,0x245452])), tiers=8
  solids.kind=3
  for(let j=0;j<tiers;j++) {
    const t=j/tiers,r=w*pow(1-t,.77),base=y+h*(.17+t*.78),cx=x+lean*(.17+t*.78),cy=base+h*(.29-.14*t)
    const n=9-j%3,top=[cx,cy,z],f=h*.022*(.18+t*t),c=mix(col,color(0x82a33a),t*t*.5)
    for(let i=0;i<n;i++) {
      const a=phase+i*tau/n+j*1.71, b=a+tau/n,mid=(a+b)/2
      const p=circle(cx,base+r*.19,z,r*.55,a),q=circle(cx,base+r*.19,z,r*.55,b)
      const tip=circle(cx,base+range(-.19,.08)*r,z,r*range(.81,1.13),mid)
      const spine=circle(cx,(cy+base)*.52,z,r*.42,mid),dark=mul(c,range(.59,.83)),light=mul(c,range(.91,1.24))
      solids.tri(top,spine,p,dark,c,dark,f,f,f);solids.tri(top,q,spine,dark,dark,c,f)
      solids.tri(spine,tip,p,c,light,dark,f,f+.036,f);solids.tri(spine,q,tip,c,dark,light,f,f,f+.036)
      solids.tri(p,tip,q,dark,dark,dark,f,f+.036,f)
      for(let k=-1;k<=1;k+=2) {
        const end=circle(cx,tip[1]+r*.066,z,r*.95,mid+k*.19),side=k<0?p:q
        solids.tri(spine,end,side,c,light,dark,f,f+.05,f)
      }
    }
  }
  solids.kind=0
}
function maple(x,z) {
  const y=ground(x,z)-.1, at=(a,b,c)=>[x+a,y+b,z+c],base=at(0,0,0),fork=at(-.25,1.48,.05),bark=color(0x693929)
  bake(x,z,2.1,.54)
  for(let i=0;i<7;i++)pole(at(0,.52,0),circle(x,y-.05,z,.68,i*.92),.14,.045,bark)
  pole(base,at(.04,.73,0),.27,.21,bark,10);pole(at(.04,.67,0),fork,.22,.16,bark,9)
  for(const [dx,dy,dz,r] of [[-1.55,2.38,.2,.87],[-1.18,3.08,-.45,1.05],[-.42,3.61,0,1.05],[.6,3.27,-.42,.94],[1.27,2.65,.1,.85],[.46,2.48,.77,.83],[-.63,2.87,.82,.82],[-.08,2.6,-1,.94]]) {
    const start=dy<2.6?at(-.12,1.07,.04):fork, bend=at(dx*.7-.13,dy*.66,dz*.69),end=at(dx,dy,dz)
    pole(start,bend,.122,.08,bark);pole(bend,end,.089,.04,bark)
    for(let i=0;i<10;i++) {
      const a=i*2.4,t=Math.sqrt(i/10),s=r*range(.46,.69),p=circle(end[0],end[1]+r*(.26-.46*t)+range(-.15,.14),end[2],r*t*.78,a)
      if(i%3===0)pole(bend,p,.048,.015,bark,5)
      const c=color(pick(dy>3?[0xffb425,0xffbc31,0xff941b,0xffcf44]:[0xf98418,0xf5671b,0xffae19,0xe55519]))
      lump(...p,s,s*.78,s,c,.067)
      for(let k=0;k<23;k++) {
        const angle=range(0,tau),v=range(-.68,.99),d=s*Math.sqrt(1-v*v),b=circle(p[0],p[1]+v*s*.79,p[2],d,angle),l=range(.06,.175)
        const m=add(b,[l*cos(angle),l*range(-.74,1.1),l*sin(angle)]),q=add(b,[l*sin(angle),l*.37,-l*cos(angle)])
        const bright=mix(c,color(0xffd23e),.47),side=add(m,[-l*.88*sin(angle),-.034,l*.88*cos(angle)])
        solids.kind=3;solids.tri(b,m,q,c,bright,bright,.066,.104,.09);solids.tri(b,side,m,c,c,bright,.066,.085,.104);solids.kind=0
      }
    }
  }
}
function meadow() {
  grass.kind=4
  for(let i=0;i<10800;i++) {
    const x=range(-5.2,5.2),z=range(-4.7,4.6),y=ground(x,z)
    if(y<range(.145,.35)||pierMask(x,z)>.78)continue
    const patch=.5+.28*sin(3*x+z)*cos(z*4-x)+.18*sin(7*x+4*z)
    const h=range(.08,.24)*(.54+patch), c=mix(color(0x659827),color(0xd8db41),patch)
    for(let j=0;j<4;j++) {
      const a=range(0,tau),r=range(.014,.036),p=circle(x,y,z,.043,a)
      const base=ground(p[0],p[2]),b=circle(p[0],base-.084,p[2],r,a+1.57),q=circle(p[0],base-.084,p[2],r,a-1.57)
      const tip=circle(p[0],base+range(.7,1.42)*h-.014,p[2],range(.13,.71)*h,a)
      const root=mul(c,.59);grass.tri(b,q,tip,root,root,mul(c,range(1.05,1.37)),0,0,h*.53)
    }
  }
  for(let i=0;i<92;i++) {
    const x=range(-5,5),z=range(-4,4),petal=color(pick([0xfff8db,0xffc427,0xfffbde,0xff7746,0xb899ff]))
    for(let j=0;j<13;j++) {
      const u=x+range(-.38,.38),v=z+range(-.34,.34),y=ground(u,v)
      if(y<.23||pierMask(u,v)>.78)continue
      const h=range(.18,.39),p=[u,y+h,v],w=h*.34,s=range(.029,.058),stem=color(0x59811d)
      grass.tri([u-.013,y-.07,v],[u+.013,y-.07,v],p,stem,stem,stem,0,0,w)
      for(let k=0;k<5;k++)grass.tri(p,circle(u,y+h+s*.72,v,s,k*1.257),circle(u,y+h+s*.42,v,s,k*1.257+1.18),color(0xffad0e),petal,petal,w)
    }
  }
}
function woodwork() {
  const plank=color(0xbe7844),dark=color(0x603423),trim=color(0xe7ab68)
  function box(pos,sizes,c,angle=0) {
    const [w,h,d]=mul(sizes,.5),corner=(u,v,t)=>add(pos,[u*w*cos(angle)+t*d*sin(angle),v*h,t*d*cos(angle)-u*w*sin(angle)])
    const a=corner(-1,-1,-1),b=corner(1,-1,-1),e=corner(-1,-1,1),f=corner(1,-1,1),g=corner(-1,1,-1),l=corner(1,1,-1),m=corner(-1,1,1),n=corner(1,1,1)
    for(const [i,j,k,o] of [[e,f,n,m],[b,a,g,l],[m,n,l,g],[a,b,f,e],[a,e,m,g],[f,b,l,n]]) {solids.tri(i,j,k,c);solids.tri(i,k,o,c)}
  }
  function lamp(x,y,z,s) {
    pole([x,y-.12,z],[x,y+.02,z],s*.49,s*.57,dark)
    solids.kind=5;box([x,y+s*.51,z],[s*.69,s,s*.69],color(0xffd77a));solids.kind=0
    for(let i=0;i<4;i++)pole(circle(x,y,z,s*.49,i*1.571+.785),circle(x,y+s,z,s*.49,i*1.571+.785),s*.044,s*.044,dark,4)
    pole([x,y+s,z],[x,y+s*1.5,z],s*.76,s*.12,dark,6);lamps.push([x,y+s*.52,z])
  }
  const angle=.26, pier=(x,y,z)=>[1.13+x*cos(angle)+z*sin(angle),y,2.54+z*cos(angle)-x*sin(angle)]
  for(let j=0;j<16;j++)box(pier(0,.336+range(-.009,.009),j*.212),[range(1.09,1.2),.106,.198],mul(plank,range(.79,1.11)),angle+range(-.022,.022))
  for(const dx of [-.52,.52]) {
    box(pier(dx,.215,1.58),[.105,.169,3.38],dark,angle)
    for(const z of [.39,1.86,3.12]) {
      const h=z===3.12&&dx<0?.96:.64,p=pier(dx,h,z)
      pole(pier(dx,-.34,z),p,.092,.08,dark,9);pole(p,add(p,[0,.016,0]),.081,.08,plank,9)
      for(let j=0;j<3;j++)pole(pier(dx,h-.1+j*.023,z),pier(dx,h-.078+j*.023,z),.086,.086,trim,9)
      if(h>.8)lamp(...p,.228)
      bake(p[0],p[2],.24,.6,true)
    }
  }
  // Painted clinker hull with a raised prow, gunwales, thwarts and an oar.
  const yaw=1.95, boat=(x,y,z)=>[3.82+x*cos(yaw)+z*sin(yaw),y,4.66+z*cos(yaw)-x*sin(yaw)]
  const red=color(0xc93d21),width=t=>.414*(1-t*t),point=(t,s,y)=>boat(width(t)*s*(.58+y*.42),-.04+.34*y+t**4*.145,t*1.19)
  for(let i=0;i<12;i++) {
    const a=i/6-1,b=(i+1)/6-1
    for(const s of [-1,1]) {
      const p=point(a,s,0),q=point(b,s,0),u=point(a,s,1),v=point(b,s,1)
      solids.tri(p,q,u,red);solids.tri(q,v,u,red);pole(u,v,.023,.023,trim,5)
    }
    const floorPoint=(t,s)=>boat(s*width(t)*.71,.058+t**4*.145,t*1.19)
    const p=floorPoint(a,1),q=floorPoint(b,1),u=floorPoint(a,-1),v=floorPoint(b,-1)
    solids.tri(p,q,u,dark);solids.tri(q,v,u,dark)
  }
  for(const t of [-.51,0,.51])box(boat(0,.24,t*1.19),[width(abs(t)+.089)*1.79,.047,.21],plank,yaw)
  pole(boat(-.32,.315,-.72),boat(.28,.34,.84),.022,.018,trim);box(boat(.31,.34,.91),[.113,.041,.33],trim,yaw+.36)
  pole(pier(.52,.52,1.86),boat(0,.421,-1.19),.011,.011,trim,5)
}
function mountains() {
  const profile=(a,phase)=>.44+.23*sin(7*a+phase)+.12*sin(17*a-phase)+.075*cos(31*a+phase)+.041*cos(62*a)+.026*sin(111*a)
  for(let layer=0;layer<4;layer++) {
    const radius=[34,54,83,125][layer],phase=[2.5,.3,4,1][layer],n=316,grid=[]
    for(let j=0;j<=9;j++) {
      const ring=[]
      for(let i=0;i<n;i++) {
        const a=i*tau/n,t=j/9,u=a+(.035*sin(a*24+phase)+.01*sin(52*a)+range(-.006,.006))*(1-t)
        const peak=profile(a,phase),h=radius*(.024+peak*[.091,.164,.233,.28][layer])
        const r=radius*(.81+t*.29+.06*sin(11*a)+.034*sin(32*a)+range(-.025,.025))
        const y=t*h+radius*(range(-.009,.009)*t-.018*(1-t)),snow=smooth((y/radius-.155+range(-.029,.025))*52)
        const c=mix(mix(color(0x1c4749),color(0x66758a),t*.72+layer*.08),color(0xfff7ef),snow)
        ring.push([[r*sin(u),y,-r*cos(u)],c])
      }
      grid.push(ring)
    }
    for(let j=0;j<9;j++)for(let i=0;i<n;i++) {
      const k=(i+1)%n,[a,ca]=grid[j][i],[b,cb]=grid[j][k],[c,cc]=grid[j+1][i],[d,cd]=grid[j+1][k]
      far.tri(a,c,b,ca,cc,cb);far.tri(b,c,d,cb,cc,cd)
    }
  }
  const cone=tree.getAttribute('position')
  const shore=a=>24+2.1*cos(a*6)+sin(a*13)+.55*cos(23*a)
  const coast=(a,d,y)=>[(shore(a)+d)*sin(a),y,-(shore(a)+d)*cos(a)]
  const pine=color(0x214652),bank=color(0x57625e)
  for(let i=0;i<400;i++){
    const a=i*tau/400,b=(i+1)*tau/400
    const p=coast(a,0,-.08),q=coast(b,0,-.08),m=coast(a,1,.31+.14*sin(a*31)),n=coast(b,1,.31+.14*sin(b*31))
    const u=coast(a,10,1),v=coast(b,10,1)
    far.tri(p,q,m,bank,bank,pine);far.tri(q,n,m,bank,pine,pine)
    far.tri(m,n,u,pine);far.tri(n,v,u,pine)
  }
  for(let i=0;i<1900;i++) {
    const a=range(0,tau),r=shore(a)+range(1,7),x=r*sin(a),z=-r*cos(a)
    const h=.54+range(.5,1.83)*(.84+.29*cos(9*a)+.16*cos(33*a))*(r-13)*.069,c=mul(color(0x174251),range(.66,1.11))
    for(let j=0;j<3;j++) {
      const theta=j*tau/3,w=h*.18*cone.getY(0)/1.5
      far.tri(circle(x,-.16,z,w,theta),[x,h,z],circle(x,-.16,z,w,theta+tau/3),c)
    }
  }
}
export function buildIsland(solidMat,farMat) {
  land();mountains()
  for(const [x,z,h] of [[-3.41,.34,3.52],[-2.67,-1.27,3.88],[-3.96,-.74,2.61],[-2,-2.51,3.06],[.59,-2.8,2.64],[1.3,-1.77,3.36],[2.28,-.85,4.38],[3.29,-1.22,3.24],[3.92,-.17,2.43],[2.82,.72,1.83],[-2.83,1.67,1.42],[-4.21,1.12,1.62]])fir(x,z,h)
  maple(-.79,.29)
  for(const [x,z,r,h] of [[-3.53,1.84,1.11,.97],[-4.42,1.52,.74,.73],[-2.88,2.51,.73,.62],[-2.16,3.13,.61,.52],[3.8,1.33,1.09,1.14],[4.73,.65,.95,.81],[3.19,2.23,.7,.73],[2.32,1.33,.47,.44],[-.9,2.02,.51,.38],[-.36,2.25,.34,.25],[-4.98,2.13,.61,.53],[-5.46,2.76,.44,.55],[5.57,.28,.74,.76]]) boulder(x,z,r,h)
  for(let i=0;i<265;i++) {
    const a=range(0,tau),r=range(3.78,5.84),x=r*1.04*cos(a),z=r*.93*sin(a),size=range(.054,.35)*(z>2&&x>-.9?.47:1)
    if(ground(x,z)>-size*.74)boulder(x,z,size)
  }
  for(let i=0;i<52;i++) {
    const x=range(-4.5,4.5),z=range(-3.7,3.3),y=ground(x,z)
    if(y<.36||z>1&&x>-.9&&x<1.85)continue
    const c=color(pick([0x589524,0x789f22,0x428139,0x9aae25]))
    bake(x,z,.63,.46)
    for(let j=0;j<5;j++)lump(x+range(-.22,.22),y+range(.01,.19),z+range(-.23,.23),.24,range(.13,.31),.26,c,.047)
  }
  meadow();woodwork()
  const field=new T.DataTexture(pixels,mapSize,mapSize)
  field.minFilter=field.magFilter=T.LinearFilter;field.needsUpdate=true
  return {field,lamps,landscape:far.mesh(farMat),island:solids.mesh(solidMat),meadow:grass.mesh(solidMat)}
}
