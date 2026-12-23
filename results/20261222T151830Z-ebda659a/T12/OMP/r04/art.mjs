import {W, H, LIMIT, HZ, LURE_RANGE, reflect} from './game.mjs'

const TAU = Math.PI*2
const mint = '#59ffdc', gold = '#ffd366', rose = '#ff6678'
const sin = Math.sin, cos = Math.cos
function disk(c,x,y,r,color) {
  c.fillStyle = color
  c.beginPath(); c.arc(x,y,r,0,TAU); c.fill()
}
function ring(c,x,y,r,color,width=1) {
  c.strokeStyle=color; c.lineWidth=width
  c.beginPath(); c.arc(x,y,r,0,TAU); c.stroke()
}
function shape(c,fill,...pts) {
  c.fillStyle=fill; c.beginPath(); c.moveTo(pts[0],pts[1])
  for (let i=2; i<pts.length; i+=2) c.lineTo(pts[i],pts[i+1])
  c.closePath(); c.fill()
}
function halo(c,x,y,r,rgb,strength) {
  const g = c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,`rgba(${rgb},${strength})`); g.addColorStop(1,`rgba(${rgb},0)`)
  disk(c,x,y,r,g)
}
function reef(c,x,y,scale,flip) {
  c.save(); c.translate(x,y); c.scale(scale*flip,scale)
  shape(c,'#092237',-12,0,-15,-184,12,-147,43,-130,56,-102,82,-96,113,-61,172,-55,196,-32,296,-20,344,0)
  shape(c,'#0d3649',-8,-148,43,-130,56,-102,82,-96,113,-61,76,-72,47,-94,34,-119)
  shape(c,'#105065',91,-60,172,-55,196,-32,160,-45,121,-44)
  function coral(x,y,s,color) {
    c.save(); c.translate(x,y); c.scale(s,s)
    c.strokeStyle=color; c.lineJoin='round'; c.lineCap='round'
    function branch(x,y,angle,length,n) {
      const u=x+length*sin(angle), v=y-length*cos(angle)
      c.lineWidth=n*1.7; c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); c.stroke()
      if (n>1) {
        branch(u,v,angle-.48,length*.78,n-1)
        branch(u,v,angle+.62,length*.65,n-1)
      } else disk(c,u,v,2.1,color)
    }
    branch(0,0,.12,24,4); c.restore()
  }
  coral(56,-81,.94,'#176274'); coral(188,-22,.58,'#176073')
  for (let i=0; i<7; i++) {
    const h = 35+28*cos(i*5)
    shape(c,i%2 ? '#0a4153':'#0e5662',102,-42,70+12*i,-40-h,91+7*i,-48,120,-36)
  }
  shape(c,'#06182a',-15,6,-5,-130,30,-89,56,-82,81,-52,146,-31,195,-26,224,-9,288,6)
  shape(c,'#0c2e42',33,-85,56,-82,81,-52,146,-31,77,-42)
  coral(18,-32,.76,'#187080'); coral(142,-5,.53,'#0d475b')
  for (let i=0;i<7;i++) disk(c,57+12*i,-12-14*sin(i*.56),1.7,'#3a9a9e')
  c.restore()
}

// All terrain is scenery. Bake it once, separate from moving actors and FX.
function water(scale) {
  const canvas=document.createElement('canvas')
  canvas.width=W*scale; canvas.height=H*scale
  const c=canvas.getContext('2d'); c.scale(scale,scale)
  const g=c.createLinearGradient(0,0,0,H)
  g.addColorStop(0,'#13617a'); g.addColorStop(.4,'#0b3a56'); g.addColorStop(1,'#081f38')
  c.fillStyle=g; c.fillRect(0,0,W,H)
  halo(c,367,-94,592,'54,209,204',.14)
  const beam=c.createLinearGradient(0,0,0,380)
  beam.addColorStop(0,'#81ffec1c'); beam.addColorStop(1,'#62ebec00')
  for (const [x,w] of [[66,26],[205,102],[325,31],[490,48],[745,131],[897,23]]) shape(c,beam,x,0,x+w,0,x+w-124,410,x-224,410)
  for (let j=0;j<4;j++) {
    c.beginPath(); c.moveTo(0,0)
    for(let i=0;i<=W;i+=10) c.lineTo(i,6+j*5+6*sin(i*.018+j)+4*sin(i*.04+j)+2*sin(i*.073))
    c.lineTo(W,0); c.fillStyle='#56ecee0c'; c.fill()
  }
  for (let r=60;r<600;r+=60) ring(c,480,270,r,'#96ffff0c')
  c.fillStyle='#9ee7f121'
  for (let x=0;x<=W;x+=60) for(let y=30;y<H;y+=60) {
    c.fillRect(x-2.5,y-.5,5,1); c.fillRect(x-.5,y-2.5,1,5)
  }
  for (let i=0;i<440;i++) disk(c,(i*313.7)%W,(i*i*7.13)%H,.4+(i%5)*.19,'#b9fff524')
  for (let side=0;side<2;side++) {
    c.save(); c.translate(side*W,H); c.scale(side ? -1:1,1)
    for(let k=0;k<3;k++) {
      c.beginPath(); c.moveTo(-5,0)
      for(let x=0;x<=540;x+=30) c.lineTo(x,-25-167*Math.exp(-x/123)+19*sin(.034*x+k)-18*sin(x*.075+k*4)-k*19)
      c.lineTo(540,0);c.fillStyle='#06183238';c.fill()
    }
    c.restore()
  }
  reef(c,0,H,1.04,1);reef(c,W,H,1.32,-1)
  const shade=c.createRadialGradient(W/2,H/2,206,W/2,H/2,570)
  shade.addColorStop(0,'#030f1e00');shade.addColorStop(1,'#030f1e63');c.fillStyle=shade;c.fillRect(0,0,W,H)
  c.strokeStyle='#73e3df29'; c.strokeRect(8.5,8.5,943,523)
  c.fillStyle='#72dad84d'
  for(let i=30;i<W;i+=30) for (const y of [8,528]) c.fillRect(i,y,1,4)
  for(let i=30;i<H;i+=30) for (const x of [8,948]) c.fillRect(x,i,4,1)
  return canvas
}
const violet = '#e3a2ff'
function reefWarning(c,game,time) {
  const mark=game.ambush
  if (!mark) return
  c.save();c.translate(mark.x,mark.y)
  const pulse=sin(time*18)
  halo(c,0,0,65,'225,87,255',.55)
  disk(c,0,0,22,'#401753a8')
  ring(c,0,0,22,violet,2)
  c.setLineDash([5,5]);ring(c,0,0,22+mark.ticks*.6,'#ffdaff',2);c.setLineDash([])
  c.textAlign='center';c.font='bold 28px sans-serif';c.fillStyle='white';c.fillText('!',0,10+pulse*2)
  const x=Math.max(100,Math.min(W-100,mark.x))-mark.x, y=mark.y<H/2?66:-66
  c.fillStyle='#2c1740ec';c.beginPath();c.roundRect(x-86,y-15,172,30,12);c.fill()
  c.font='bold 15px "Microsoft YaHei", sans-serif';c.fillStyle='#fbe3ff';c.fillText('伏鱼出没 · 向内绕行',x,y+5)
  c.restore()
}
function exposureBar(c,game) {
  if (!game.exposure) return
  const {x,y}=game.player
  const left=Math.max(6,Math.min(W-58,x-26)), top=y>H-50?y-33:y+28
  c.fillStyle='#201332';c.fillRect(left,top,52,7)
  c.fillStyle=violet;c.fillRect(left+1,top+1,50*game.exposure,5)
}
function drawFish(c,f,time,wobble=sin(time*6+f.id*5)) {
  const isGold=f.hp===2, color=isGold ? gold:rose, dark=isGold ? '#b66032':'#b02e5c'
  c.save();c.translate(f.x,f.y);c.rotate(f.angle)
  if (cos(f.angle)<0) c.scale(1,-1)
  halo(c,0,0,38,isGold?'244,162,56':'255,63,111',.25)
  if (f.diveAt) {
    halo(c,0,0,40,'216,74,255',.65)
    ring(c,0,0,22,violet,2)
    for(let i=0;i<8;i++) {
      c.rotate(TAU/8);shape(c,violet,21,-3,27,0,21,3)
    }
  }
  c.save();c.translate(-10,0);c.rotate(wobble*.27)
  shape(c,color,4,0,-12,-9,-10,0,-12,9);c.restore()
  shape(c,dark,-9,-5,-12,-15,2,-10,8,-6,4,9,-6,14,-6,6)
  shape(c,'#06182b',-14,0,-8,-9,3,-12,12,-8,17,1,9,8,1,11,-9,7)
  shape(c,f.flash?'#fff':color,-13,0,-7,-8,3,-10,11,-6,15,1,7,7,-2,9,-9,5)
  shape(c,dark,-12,0,-4,1,1,7,8,6,-1,9,-9,5)
  shape(c,'#ffe1b6',-7,-6,2,-9,8,-6,0,-7)
  shape(c,'#401e39',3,3,15,0,10,6)
  shape(c,'#fff4e1',7,2.3,11,1.3,10,4.5)
  disk(c,5,-2,4.2,'#341b35');disk(c,6,-1.7,1.9,'#fff6ce')
  shape(c,color,-1,-7,11,-6,6,-4)
  if(isGold) {
    shape(c,'#fff0a6',-8,-7,-4,-10,0,-1,-4,9,-8,7,-5,-1)
    ring(c,0,0,18,'#ffda74bb',1.6)
  }
  c.restore()
}
// Bake the existing vector art at backing-store resolution. Only tail angle
// is sampled (17 poses); boat-facing orientation and positions stay continuous.
function fishSheet(scale) {
  const sheet=document.createElement('canvas'), size=80*scale
  sheet.width=17*size;sheet.height=3*size
  const pen=sheet.getContext('2d')
  pen.scale(scale,scale)
  for(let row=0;row<3;row++) for(let frame=0;frame<=16;frame++) {
    drawFish(pen,{x:40+frame*80,y:40+row*80,angle:0,hp:row===1?2:1,flash:row===2},0,frame/8-1)
  }
  return (c,fish,t)=>{
    for(const f of fish) {
      if(f.diveAt) {
        c.setTransform(scale,0,0,scale,0,0)
        drawFish(c,f,t)
        continue
      }
      const frame=Math.round(8+8*sin(t*6+f.id*5)), row=f.hp===2?1:f.flash?2:0
      const u=cos(f.angle)*scale,v=sin(f.angle)*scale
      c.setTransform(u,v,u<0?v:-v,u<0?-u:u,f.x*scale,f.y*scale)
      c.drawImage(sheet,frame*size,row*size,size,size,-40,-40,80,80)
    }
    c.setTransform(scale,0,0,scale,0,0)
  }
}
function submarine(c,game,time) {
  const {x,y}=game.player
  c.save();c.translate(x,y)
  halo(c,0,0,46,'255,215,83',.27)
  if (game.shield) {
    disk(c,0,0,23,'#87fff522');ring(c,0,0,23,'#b5ffff85')
    c.strokeStyle=mint;c.lineWidth=3;c.beginPath();c.arc(0,0,23,-Math.PI/2,TAU*game.shield/102-Math.PI/2);c.stroke()
  }
  c.rotate(game.heading)
  if (cos(game.heading)<0) c.scale(1,-1)
  if(game.moving) for(let i=0;i<5;i++) {
    const f = (time*2+i*.21)%1
    ring(c,-18-f*24,(4+i)*sin(i*11+f*3),2-f,'#d1fffa99')
  }
  const beam=c.createLinearGradient(13,0,92,0);beam.addColorStop(0,'#fffda440');beam.addColorStop(1,'#fffda400')
  shape(c,beam,14,-3,96,-31,96,31,14,3)
  c.fillStyle='#193045';c.fillRect(-20,-5,9,10);c.fillRect(-6,-16,10,8)
  c.fillStyle='#ffb43e';c.fillRect(-4,-14,6,6);c.fillRect(-5,-15,10,3)
  c.fillStyle='#ffcf55';const blade=3+6*Math.abs(sin(time*17));c.fillRect(-22,-blade,4,blade*2)
  c.fillStyle='#ffad30';c.beginPath();c.roundRect(-16,-11,34,23,13);c.fill();c.strokeStyle='#09263b';c.lineWidth=2;c.stroke()
  c.fillStyle=gold;c.beginPath();c.roundRect(-15,-10,32,17,10);c.fill()
  c.fillStyle='#fff5a3';c.fillRect(-8,-8,12,2);c.fillRect(16,-3,3,6)
  disk(c,6,0,8,'#173349');disk(c,6,0,5.8,'#26bed1');disk(c,7,-2,2.8,'#d7ffff')
  c.fillStyle='#a56330';c.fillRect(-10,-3,2,6);c.fillRect(-6,-3,2,6)
  c.restore()
}
function route(c,points,close=false) {
  c.beginPath(); c.moveTo(points[0].x,points[0].y)
  for (let i=1;i<points.length;i++) c.lineTo(points[i].x,points[i].y)
  if (close) c.closePath()
}
function guide(c,t) {
  c.save();c.translate(W/2,H/2)
  c.fillStyle='#65ffdc0a';c.fillRect(0,0,178,125)
  c.setLineDash([6,7]);c.strokeStyle='#81ffdfa0';c.lineWidth=2;c.lineDashOffset=-t*24;c.strokeRect(0,0,178,125);c.setLineDash([])
  for (const [x,y,a] of [[103,0,0],[178,61,1],[85,125,2],[0,69,3]]) {
    c.save(); c.translate(x,y);c.rotate(a*Math.PI/2);shape(c,'#92ffe4',7,0,-5,-6,-3,0,-5,6);c.restore()
  }
  c.font='bold 13px "Microsoft YaHei", sans-serif';c.textAlign='center';c.fillStyle='#9bffea';c.fillText('你',0,-40)
  shape(c,mint,-5,-34,5,-34,0,-28);c.restore()
}
function trail(c,game,t) {
  const {points,length}=game.trail
  if (length<1) return
  route(c,points)
  c.strokeStyle='#31f8d928';c.lineWidth=13;c.stroke()
  c.strokeStyle='#26f9da55';c.lineWidth=7;c.stroke()
  c.strokeStyle=mint;c.lineWidth=3;c.stroke()
  c.setLineDash([2,15]);c.lineDashOffset=-t*35;c.strokeStyle='#edffff';c.lineWidth=2;c.stroke();c.setLineDash([])
  const {x,y}=points[0], color=length>LIMIT*.9 ? gold : mint
  disk(c,x,y,5,color);ring(c,x,y,9+1.5*sin(t*6),color,1.5)
}
function equipment(c,game,t) {
  const {lure,net,axis}=game
  c.save()
  if(lure) {
    disk(c,lure.x,lure.y,LURE_RANGE,'#ffd3660a')
    c.setLineDash([6,10]);ring(c,lure.x,lure.y,LURE_RANGE,'#ffda7888',1.5);c.setLineDash([])
    ring(c,lure.x,lure.y,16+24*(t%1),gold,1.5)
    disk(c,lure.x,lure.y,11,'#503b29');ring(c,lure.x,lure.y,11,gold,2)
    shape(c,gold,lure.x,lure.y-8,lure.x+6,lure.y,lure.x,lure.y+8,lure.x-6,lure.y)
  }
  if(net) {
    c.setLineDash([9,5]);c.lineDashOffset=-20*t
    c.strokeStyle='#ff98ce';c.lineWidth=3;c.fillStyle='#ed68ac30'
    route(c,net.loop,true);c.fill();c.stroke()
    if(net.mirror) {route(c,net.mirror,true);c.fill();c.stroke()}
    c.setLineDash([])
    const origin=net.loop[0]
    const x=Math.max(50,Math.min(W-50,origin.x))
    let y=origin.y<70 ? origin.y+60 : origin.y-60
    if(Math.abs(game.player.x-x)<74 && Math.abs(game.player.y-y)<48) {
      y=game.player.y<H/2 ? game.player.y+60 : game.player.y-60
    }
    c.fillStyle='#3a1e3e';c.beginPath();c.roundRect(x-44,y-12,88,24,10);c.fill()
    c.fillStyle='#ffbce0';c.font='bold 14px sans-serif';c.textAlign='center'
    c.fillText(`F 收网 ${(net.left/HZ).toFixed(1)}`,x,y+5)
  }
  if(game.levels[1]) {
    const p=reflect(game.player,axis)
    c.setLineDash([8,6]);c.lineDashOffset=-t*30;c.lineWidth=3;c.strokeStyle='#99c2ff'
    c.save();c.translate(axis==='x'?W:0,axis==='y'?H:0);c.scale(axis==='x'?-1:1,axis==='y'?-1:1)
    route(c,game.trail.points);c.stroke();c.restore();c.setLineDash([])
    c.translate(p.x,p.y);c.rotate((axis==='x'?Math.PI:0)-game.heading)
    disk(c,0,0,17,'#5a92fe44');ring(c,0,0,17,'#99c2ff',1.5)
    shape(c,'#bdd7ff',13,0,-9,9,-5,0,-9,-9)
  }
  c.restore()
}
function effect(c,e) {
  const a=e.age, f=a/e.life
  c.save(); c.globalAlpha=Math.min(1,(1-f)*2)
  if(e.type==='upgrade') {
    c.fillStyle='#072833ed';c.beginPath();c.roundRect(W/2-134,20,268,36,16);c.fill()
    c.font='bold 16px sans-serif';c.textAlign='center';c.fillStyle=mint
    c.fillText('获得改装点 · 按 U 选择战术',W/2,44)
  } else if (e.type==='loop') {
    const {x,y}=e.loop[0], color=e.hit?mint:'#b6dce3'
    if (a<31) {
      route(c,e.loop,true);c.fillStyle=e.hit?'#51ffdb42':'#e0ffff13';c.fill();c.strokeStyle=color;c.lineWidth=4*(1-a/31);c.stroke()
      if(e.mirror) {route(c,e.mirror,true);c.fillStyle='#78aaff38';c.strokeStyle='#a5c7ff';c.fill();c.stroke()}
    }
    const text = e.count ? `捕获 +${e.count}${e.heal ? '   修复 +1':''}` : e.hit?'破甲！':'空网'
    c.font='bold 18px "Microsoft YaHei", sans-serif';c.textAlign='center';c.strokeStyle='#082434';c.lineWidth=4;c.fillStyle=color
    const px=Math.max(85,Math.min(W-85,x)),py=y<90 ? y+54-f*18:y-33-f*30
    c.strokeText(text,px,py);c.fillText(text,px,py)
  } else {
    const hurt=e.type==='hurt', color=hurt?rose:e.armored?gold:mint
    ring(c,e.x,e.y,10+35*f,color,2*(1-f))
    for(let i=0;i<11;i++) {
      const r=7+(i%4+3)*8*Math.sqrt(f), angle=i*2.4
      disk(c,e.x+cos(angle)*r,e.y+sin(angle)*r-f*13,3-2*f,i%3 ? color:'#fff')
    }
    if(hurt) { c.strokeStyle='#ff5269a6';c.lineWidth=36*(1-f);c.strokeRect(0,0,W,H) }
  }
  c.restore()
}
export function createRenderer(canvas) {
  const scale=Math.min(2,Math.max(1,Math.ceil(devicePixelRatio*canvas.clientWidth/W)))
  canvas.width=W*scale;canvas.height=H*scale
  const c=canvas.getContext('2d',{alpha:false}), bg=water(scale)
  let sprites
  c.scale(scale,scale);c.lineCap='round';c.lineJoin='round'
  return (game,t,fx,stick) => {
    c.drawImage(bg,0,0,W,H)
    for(let i=0;i<42;i++) {
      const x=(i*137.8)%W+9*sin(t+i), y=H+4-(i*83.1+t*(5+i%7))%(H+10)
      ring(c,x,y,1+i%4*.8,'#aafff540')
    }
    const dense=game.fish.length>64
    if(dense) {
      sprites ??= fishSheet(scale)
      sprites(c,game.fish,t)
    }
    if(game.state==='ready') guide(c,t)
    if(game.spent) equipment(c,game,t)
    trail(c,game,t)
    if(!dense) for(const f of game.fish) drawFish(c,f,t)
    reefWarning(c,game,t)
    for(const e of fx) effect(c,e)
    submarine(c,game,t)
    if(game.armed) ring(c,game.player.x,game.player.y,27,'#ff98ce',2.5)
    exposureBar(c,game)
    if(stick) {
      disk(c,stick.x,stick.y,36,'#0b1a2966');ring(c,stick.x,stick.y,36,'#ffffff55',2)
      disk(c,stick.x+stick.dx*28,stick.y+stick.dy*28,12,'#adfff1cc')
    }
  }
}
