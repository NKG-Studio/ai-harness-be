import * as T from './three.module.js'
import {rock,tree} from './assets.mjs'
const V=(...args)=>new T.Vector3(...args), tau=2*Math.PI
let seed=675
const r=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const pick=a=>a[Math.floor(r(0,a.length))]
const clip=x=>Math.min(1,Math.max(0,x))
const smooth=x=>clip(x)**2*(3-2*clip(x))
const {sin,cos,hypot,exp}=Math
const rgb=hex=>V(hex>>16,(hex>>8)&255,hex&255).multiplyScalar(1/255)
const tint=(hex,v)=>rgb(hex).multiplyScalar(v)
let pos=[],colors=[],extra=[]
function vertex(p,c,w=0,k=0){
 pos.push(p.x,p.y,p.z); colors.push(c.x,c.y,c.z);extra.push(w,k)
}
function tri(a,b,c,col,w=0,k=0){
 vertex(a,col,w,k);vertex(b,col,w,k);vertex(c,col,w,k)
}
function finish(){
 const g=new T.BufferGeometry()
 for(const [key,arr,n] of [['position',pos,3],['albedo',colors,3],['data',extra,2]])g.setAttribute(key,new T.Float32BufferAttribute(arr,n))
 g.computeVertexNormals();pos=[];colors=[];extra=[]
 return g
}
const geo=[rock,new T.IcosahedronGeometry(1,0),new T.IcosahedronGeometry(1,1),new T.BoxGeometry(),tree].map(g=>g.index?g.toNonIndexed():g)
function form(i,p,x,y,z,col,ang=0,w=0,k=0,tilt=0,rough=0){
 let a=geo[i].attributes.position,q=new T.Quaternion().setFromEuler(new T.Euler(tilt,ang,0,'YXZ')),pt=V()
 for(let j=0;j<a.count;j++){
  pt.fromBufferAttribute(a,j)
  let h=pt.y
  if(rough)pt.multiplyScalar(1+rough*sin(pt.x*13+pt.y*28+pt.z*7+ang))
  pt.multiply(V(x,y,z)).applyQuaternion(q).add(p)
  vertex(pt,col.clone().multiplyScalar(1+(i===3?0:.155)*h),w*(1+.26*h),k)
 }
}
function rod(a,b,ra,rb,c,n=7,w=0,k=0){
 let dir=b.clone().sub(a).normalize(),u=V(1,0,0).cross(dir)
 if(u.length()<.1)u=V(0,0,1).cross(dir)
 u.normalize()
 let v=dir.clone().cross(u)
 function at(i,p,d){let t=i*tau/n;return p.clone().addScaledVector(u,d*sin(t)).addScaledVector(v,d*cos(t))}
 for(let j=0;j<n;j++){
  let A=at(j,a,ra),B=at(j+1,a,ra),C=at(j,b,rb),D=at(j+1,b,rb)
  tri(A,C,B,c,w,k);tri(C,D,B,c,w,k);tri(C,b,D,c,w,k)
 }
}
function height(x,z){
 let a=Math.atan2(z,x),d=hypot(x*.91,z*1.08)+.3*sin(a*3+1)+.19*cos(a*7)+.08*sin(11*a)+.05*sin(5*x+4*z)
 let h=(4.85-d)*.29
 return Math.min(h,.66)+.055*sin(x*2+z)*sin(z*1.7)+.025*cos(4*z-x)*sin(3*x)
 +.92*exp(-.25*((x+1.65)**2+(z+1)**2))+.54*exp(-.62*((x-2.6)**2+(z+1.9)**2))-.22*smooth(z/3)*exp(-((x-1)**2))
}
const path=z=>1.12+.22*sin(z*1.9)
function land(){
 let n=160,P=(i,j)=>{let x=(i-n/2)*.092,z=(j-n/2)*.092;return V(x,height(x,z),z)}
 function face(a,b,c){
  let {x,y,z}=a.clone().add(b).add(c).multiplyScalar(.3333)
  let col=rgb(0xb59371).lerp(rgb(0xffda98),smooth(y*8)).lerp(rgb(0x98b743).lerp(rgb(0xd7ca53),.45+.27*sin(x*3+z*1.5)+.22*sin(z*4-x)),smooth((y-.14+.04*sin(z*7+x*5))*8))
  if(z>-.4)col.lerp(rgb(0xd3a066),smooth((.52-Math.abs(x-path(z)))*8)*smooth(y*5))
  tri(a,b,c,col.multiplyScalar(r(.95,1.03)))
 }
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  let a=P(i,j),b=P(i+1,j),c=P(i,j+1),d=P(i+1,j+1)
  face(a,c,b);face(b,c,d)
 }
}
export function depthMap(){
 let n=512,d=new Uint8Array(n*n)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)d[i+n*j]=Math.round(255*clip((height((i+.5)*16/n-8,(j+.5)*16/n-8)+2)/3))
 let tex=new T.DataTexture(d,n,n,T.RedFormat)
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;return tex
}
function stones(){
 for(let [x,z,s] of [[-3.6,1.6,1.05],[-4,2.45,.75],[-5,.85,1.37],[-5.65,1.3,.62],[3.85,1.1,1.2],[4.6,1.4,.78],[2.9,-2.8,1],[-1.9,-3.2,1.25],[-1,2.4,.44],[2.6,2.8,.43],[4.6,-1.7,.67]]){
  for(let i=0;i<13;i++){
   let X=x+r(-1,1)*s,Z=z+r(-.8,.8)*s,S=s*(i===0?1:r(.13,.7))
   form(0,V(X,height(X,Z)-.03,Z),S*1.3,S*r(.8,1.65),S,tint(pick([0x847b79,0x686977,0x525463,0x998884]),r(.8,1.16)),r(0,6),0,0,r(-.4,.4),.16)
  }
 }
 for(let i=0;i<490;i++){
  let a=r(0,tau),d=r(3.4,5.8),x=d*cos(a)*1.1,z=d*sin(a)*.91,s=r(.025,.21)
  form(1,V(x,height(x,z),z),s,s*r(.36,.86),s*.79,tint(pick([0xa59485,0xc9b397,0x656578]),r(.7,1.25)),a)
 }
 for(let z=-.28;z<3.76;z+=.31){
  let x=path(z)+r(-.07,.07)
  form(0,V(x,height(x,z)+.025,z),r(.52,.67),.13,.32,tint(0xb4a99e,r(.85,1.12)),r(-.2,.2),0,0,.28)
 }
}
function pine(x,z,h){
 let y=height(x,z)-.15
 rod(V(x,y,z),V(x,y+h*.91,z),h*.037,.0001,rgb(0x603934))
 let base=pick([0x175450,0x235955,0x256659,0x22555b])
 for(let l=0;l<7;l++){
  let t=l/7,R=h*(.214-.159*t)*r(.87,1.08),b=y+h*(.25+.71*t)
  let col=tint(base,.74+.56*t),a=r(0,tau)
  for(let j=0;j<13;j++){
   let P=f=>V(x+R*cos(f),b+R*.13*sin(f*5),z+R*sin(f)),f=j*tau/13+a
   let A=P(f),B=P(f+tau/13),C=V(x,b+R*1.61,z)
   tri(A,B,C,col,.2+t,1)
   let M=P(f+tau/26);M.y-=R*r(.07,.33)
   M.x=x+(M.x-x)*1.21;M.z=z+(M.z-z)*1.21
   let tip=V(x,b+R*r(.58,1.35),z)
   tri(A,M,tip,col,.2+t,1);tri(B,M,tip,col,.2+t,1);tri(A,B,M,col,.2+t,1)
  }
 }
}
function maple(x,z,s,palette){
 let root=V(x,height(x,z)-.12,z),wood=rgb(0x543034)
 let P=(a,b,c)=>V(a,b,c).multiplyScalar(s).add(root)
 function branch(a,b,r1,r2){rod(a,b,r1*s,r2*s,wood)}
 let joint=P(.19,1.2,0),fork=P(-.22,2.04,.08)
 branch(root,joint,.31,.22);branch(joint,fork,.235,.16)
 for(let j=0;j<8;j++)branch(P(0,.48,0),P(.61*sin(j*2.4),.01,.61*cos(j*2.4)),.165,.036)
 for(let j=0;j<14;j++){
  let a=j*2.4,D=j===13?.04:r(1.37,2.17)*(1-.035*j),y=1.99+j*.131
  if(s>.8&&cos(a)>.42&&j<10)D*=.57
  let mid=P(D*.64*cos(a),y-.51,D*.64*sin(a)),tip=P(D*cos(a),y,D*sin(a))
  branch(j<6?joint:fork,mid,.126,.073);branch(mid,tip,.08,.027)
  for(let m=0;m<13;m++){
   let radius=m===0?0:r(.25,.88),f=m*2.4,sz=m===0?1:r(.24,.62)
   let c=tip.clone().addScaledVector(V(radius*sin(f),r(-.29,.43),radius*cos(f)),s)
   let color=tint(palette[Math.min(3,Math.max(0,Math.floor((y-1.94)*1.68+r(-.68,1.38))))],r(.89,1.15))
   form(m===0?2:1,c,sz*s*1.12,sz*s*.62,sz*s,color,f,.61+y*.16,1,r(-.32,.32),.24)
   for(let k=0;k<17;k++){
    let u=r(-1,1),v=r(0,tau),d=Math.sqrt(1-u*u)
    let pt=c.clone().addScaledVector(V(d*sin(v)*1.14,u*.68,d*cos(v)),sz*s)
    let L=s*r(.068,.16)
    if(k%4===0)form(1,pt,L*1.44,L*.81,L*1.34,color.clone().multiplyScalar(1.13),v,.61+y*.16,1,u,.24)
    tri(pt.clone().add(V(-L,0,0)),pt.clone().add(V(L,L*.32,0)),pt.clone().add(V(0,L*r(-1,1),L)),color.clone().multiplyScalar(r(.97,1.3)),.61+y*.16,1)
   }
  }
 }
}
export const lights=[]
function shrine(){
 let x=path(.49),z=.49,y=height(x,z)-.15
 const P=(a,b,c=0)=>V(x+a,y+b,z+c),red=rgb(0xed4220),dark=rgb(0x282331),gold=rgb(0xffbc44)
 const box=(a,b,c,l,h,w,col,angle=0)=>form(3,P(a,b,c),l,h,w,col,Math.PI/2,0,0,angle)
 for(let f of [-1,1]){
  rod(P(1*f,-.12),P(.91*f,2.61),.117,.093,red,12)
  rod(P(f,-.12),P(.982*f,.46),.14,.133,dark,12)
  rod(P(.982*f,.45),P(.982*f,.49),.138,.138,gold,12)
  rod(P(f,-.08),P(f,.19),.222,.203,rgb(0x817877),8)
  rod(P(.91*f,2.38),P(.91*f,2.51),.137,.17,dark,12)
 }
 box(0,2.07,0,.145,.146,2.61,red)
 box(0,2.48,0,.244,.137,2.92,red)
 for(let j=-6;j<=6;j++){
  let t=j*.245
  box(t,2.6+.06*t*t,0,.33,.14,.258,dark,-.12*t)
  box(t,2.525+.06*t*t,0,.28,.046,.257,red,-.12*t)
 }
 box(0,2.29,0,.157,.36,.192,red)
 box(0,2.29,.087,.034,.38,.252,gold)
 box(0,2.29,.111,.035,.337,.205,dark)
 for(let i=0;i<3;i++)box(0,2.2+i*.09,.14,.012,.052,.052,gold,.785)
 let rope=t=>P(t,1.85+.17*t*t,.064)
 for(let i=-12;i<12;i++)rod(rope(i*.075),rope((i+1)*.075),.024,.024,rgb(0xcc9146),5)
 for(let i=-2;i<=2;i++){
  let p=rope(i*.313)
  for(let j=0;j<4;j++)form(3,p.clone().add(V(j%2*.036,-.038-j*.046,.022)),.065,.068,.013,rgb(0xfff8d9),Math.PI/2,.17,1,j%2?.4:-.5)
 }
 for(let [X,Z] of [[.16,2.05],[1.84,2.05],[-2,.89],[2.85,-.66]]){
  let p=V(X,height(X,Z)-.05,Z)
  lights.push(p.clone().add(V(0,.7,0)))
  function part(h,d,w,c=0x827978,k=0){form(3,p.clone().add(V(0,h,0)),w,d,w,rgb(c),0,0,k)}
  part(.1,.18,.4);part(.33,.39,.168);part(.54,.085,.37)
  part(.7,.24,.24,0xffbd58,2)
  for(let a of [-.134,.134])for(let b of [-.134,.134])form(3,p.clone().add(V(a,.7,b)),.033,.28,.033,dark)
  part(.85,.061,.46,0x494650)
  rod(p.clone().add(V(0,.86,0)),p.clone().add(V(0,1.02,0)),.31,.06,rgb(0x59535b),4)
  form(1,p.clone().add(V(0,1.04,0)),.07,.1,.07,dark)
 }
 // Cedar landing
 for(let i=0;i<13;i++)form(3,V(1.27,.176,3.74+i*.193),r(1.08,1.17),.09,.18,tint(0xaa6740,r(.8,1.14)),r(-.018,.018))
 for(let a of [.803,1.732]){
  form(3,V(a,.09,4.94),.105,.14,2.52,rgb(0x482c28))
  for(let b of [4.1,5.07,6.03]){
   rod(V(a,-.95,b),V(a,.383,b),.062,.067,rgb(0x62392c))
   for(let i=0;i<3;i++)rod(V(a,.26+i*.026,b),V(a,.28+i*.026,b),.073,.073,rgb(0xc79a64))
  }
 }
}
function meadow(){
 for(let i=0;i<18600;i++){
  let x=r(-5.4,5.4),z=r(-4.6,4.6),y=height(x,z)
  if(y<.207+r(-.03,.06)||z>-.46&&Math.abs(x-path(z))<r(.37,.6))continue
  let col=tint(pick([0x90b73a,0x8ba731,0xc0ce47,0xf3c749,0xbfc848]),r(.77,1.15)),h=r(.054,.242)*(.78+.25*sin(x*3+z*4))
  for(let j=0;j<4;j++){
   let a=r(0,tau),dx=.026*cos(a),dz=.026*sin(a),p=V(x+r(-.046,.046),y-.034,z+r(-.046,.046))
   vertex(p.clone().add(V(dx,0,dz)),col.clone().multiplyScalar(.61),0,1)
   vertex(p.clone().add(V(-dx,0,-dz)),col.clone().multiplyScalar(.61),0,1)
   vertex(p.clone().add(V(dz*3.1,h*r(.74,1.34),-dx*3.1)),col.clone().multiplyScalar(1.26),h*1.72,1)
  }
  if(r()<.052){
   let top=V(x,y+h+.084,z)
   rod(V(x,y,z),top,.008,.004,rgb(0x6d892b),3,.16,1)
   let petal=rgb(pick([0xff5323,0xffc221,0xfffbe3,0xfff6e3]))
   form(1,top,.026,.023,.026,rgb(0xff9925),0,.32,1)
   for(let j=0;j<6;j++){
    let a=j*tau/6+x*3,d=V(sin(a),.37+.34*cos(a),cos(a)),v=V(-cos(a),.01,sin(a))
    let A=top.clone().addScaledVector(d,.033).addScaledVector(v,.022),B=top.clone().addScaledVector(d,.033).addScaledVector(v,-.022)
    tri(top,A,B,petal,.32,1);tri(A,B,top.clone().addScaledVector(d,.061),petal,.32,1)
   }
  }
 }
 for(let [x,z] of [[-2,4.6],[-3,4.1],[3.6,3.7],[5.4,-1],[-5.5,-2]]){
  for(let i=0;i<23;i++){
   let p=V(x+r(-.71,.71),r(.009,.027),z+r(-.42,.42)),s=r(.057,.19)
   if(height(p.x,p.z)>0)continue
   form(1,p,s,.012,s,tint(0x609941,r(.81,1.3)),r(0,6))
   if(r()<.14)for(let j=0;j<7;j++)form(1,p.clone().add(V(.048*sin(j),.047,.048*cos(j))),.035,.079,.032,rgb(0xffa6ac),j,0,0,.72)
  }
 }
}
export function island(){
 land();stones();shrine()
 for(let args of [[-3.76,-1.34,3.51],[-4.2,-.56,2.4],[-2.54,-2,4],[3.05,-1.68,4.52],[3.93,-1.34,3.28],[4.49,-.72,2.25],[2.65,-2.6,3.23],[-.67,-3.05,2.73],[-.18,-2.9,2.13],[-3,1,1.44]])pine(...args)
 maple(-1.83,-.92,.96,[0xcb3218,0xf45b13,0xff9715,0xffc327])
 maple(3.16,.38,.44,[0xa91921,0xd61d1c,0xf43813,0xff711f])
 maple(-3.38,.45,.43,[0xbc2319,0xf34319,0xf56616,0xffa525])
 meadow()
 return finish()
}

export function distance(){
 seed=52461
 for(let l=0;l<3;l++){
  let R=[34,55,86][l],n=[264,211,239][l],m=14
  const peak=a=>.51+.17*sin(9*a+l)+.115*cos(17*a+3*l)+.09*sin(28*a)+.09*cos(5*a+l)+.06*sin(55*a)
  function point(i,j){
   let a=tau*i/n,t=j/m,u=a+.016*sin(t*6+a*9)+.031*t,radius=R*(.78+.33*t+.052*sin(7*a+2*l)+.033*sin(a*25+t*4))
   let h=([5.5,13,25][l]*peak(a+l)*t**1.12)-.53
   if(l===0)h*=.68+.43*sin(a*5+1)
   return V(radius*sin(u),h,-radius*cos(u))
  }
  function facet(a,b,c){
   let y=(a.y+b.y+c.y)/3
   let col=[0x225459,0x445975,0x586488][l]
   if(l===2&&y>10.3+r(-1.95,1.95))col=0xfff5ef
   else if(l===1&&y>10+r(-1.4,1.4))col=0xbac7cf
   else if(y<.38)col=0x414656
   tri(a,b,c,tint(col,r(.91,1.08)),0,3)
  }
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
   let A=point(i,j),B=point(i+1,j),C=point(i,j+1),D=point(i+1,j+1)
   facet(A,B,C);facet(B,C,D)
   if(l===0&&A.y>.08)for(let k=0;k<3;k++){
    let p=A.clone().lerp(B,k/3),h=r(.48,1.96)
    form(4,p,.18*h,h*.54,.18*h,tint(0x194752,r(.72,1.2)),i,0,3)
   }
  }
 }
 return finish()
}
export function cloudBank(){
 for(let i=0;i<30;i++){
  let a=i*2.4,d=r(112,148),h=r(14,43)+4*sin(i*4.2),size=r(4,13)
  for(let j=0;j<13;j++){
   let t=r(-1,1),s=(1-.58*Math.abs(t))*size*r(.45,1.12)
   let p=V(d*sin(a)+t*size*1.95,h+s*.37+r(-1,1),d*cos(a)+r(-size,size)*.61)
   form(2,p,s*1.52,s*r(.37,.73),s,V(.89,.89,.89),j,0,4,0,.06)
  }
 }
 return finish()
}
export function motes(){
 let arr=[]
 for(let i=0;i<420;i++)arr.push(r(-5,5),r(0,5),r(-4,4))
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(arr,3))
 return g
}

