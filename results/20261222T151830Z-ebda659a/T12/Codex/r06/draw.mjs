import {W,H,TRACK,trackLength,reflect,MIRROR,SIGNAL,LURE_TIME} from './game.mjs'
const canvas=document.querySelector('canvas')
let c=canvas.getContext('2d')
const tau=Math.PI*2, aqua='#48ffe2', pink='#ff4665'
const bg=document.createElement('canvas')
const b=bg.getContext('2d')
function line(color,width,ctx=c){
  ctx.strokeStyle=color
  ctx.lineWidth=width
  ctx.stroke()
}
function disk(x,y,r,color,ctx=c){
  ctx.fillStyle=color
  ctx.beginPath()
  ctx.arc(x,y,r,0,tau)
  ctx.fill()
}
function halo(x,y,r,color,ctx=c){
  const h=ctx.createRadialGradient(x,y,0,x,y,r)
  h.addColorStop(0,color)
  h.addColorStop(1,color.slice(0,7)+'00')
  disk(x,y,r,h,ctx)
}
function shape(color,...ps){
  c.fillStyle=color
  c.beginPath()
  for(let i=0;i<ps.length;i+=2)c.lineTo(ps[i],ps[i+1])
  c.closePath()
  c.fill()
}
function trace(ps){
  c.beginPath()
  for(const p of ps)c.lineTo(p.x,p.y)
}
let invalid=true
export const needsDraw=()=>invalid
function background(){
  invalid=true
  const scale=Math.min(2,Math.max(1,canvas.clientWidth*devicePixelRatio/W))
  bg.width=canvas.width=Math.round(W*scale)
  bg.height=canvas.height=Math.round(H*scale)
  b.scale(bg.width/W,bg.height/H)
  b.fillStyle='#081323'
  b.fillRect(0,0,W,H)
  halo(480,245,550,'#113458a6',b)
  halo(95,416,360,'#04515b40',b)
  halo(807,180,300,'#39357830',b)
  b.beginPath()
  for(let x=0;x<W;x+=40){b.moveTo(x,0);b.lineTo(x,H)}
  for(let y=30;y<H;y+=40){b.moveTo(0,y);b.lineTo(W,y)}
  line('#529bcd21',1,b)
  b.beginPath()
  for(let x=80;x<W;x+=80)for(let y=30;y<H;y+=80){
    b.moveTo(x-3,y);b.lineTo(x+3,y)
    b.moveTo(x,y-3);b.lineTo(x,y+3)
  }
  line('#6cc3f83a',1.3,b)
  for(let i=0;i<230;i++){
    const x=(Math.sin(i*81.78)*.5+.5)*W, y=(i*157.37)%H
    disk(x,y,i%6===0?1.25:.7,i%3?'#89d4ff59':'#60b7ff97',b)
  }
  // Recessed border, navigation ticks and illuminated corner brackets.
  b.beginPath()
  b.roundRect(1,1,W-2,H-2,15)
  line('#385875',2,b)
  for(let i=0;i<4;i++){
    b.save()
    b.translate(i&1?W:0,i&2?H:0)
    b.scale(i&1?-1:1,i&2?-1:1)
    b.beginPath()
    b.moveTo(4,44);b.lineTo(4,16);b.quadraticCurveTo(4,4,16,4);b.lineTo(44,4)
    b.shadowColor=aqua;b.shadowBlur=10
    line('#56e2e7',3,b)
    b.shadowBlur=0
    b.fillStyle='#44617d'
    for(let x=128;x<480;x+=16)b.fillRect(x,6,1.2,x%80?4:8)
    for(let y=80;y<270;y+=16)b.fillRect(6,y,y%80?4:8,1.2)
    b.restore()
  }
}
new ResizeObserver(background).observe(canvas)
background()

function trail(g,t){
  const path=g.path
  if(path.length<2)return
  c.save()
  trace(path)
  c.lineJoin=c.lineCap='round'
  if(g.enemies.length>=64)line('#021826df',10)
  line('#10ffdf12',19)
  line('#10ffdf22',10)
  c.shadowBlur=13;c.shadowColor='#0ff'
  line('#00edcd',5)
  c.shadowBlur=0
  line('#b6fff5',2.1)
  c.setLineDash([20,85])
  c.lineDashOffset=-t*75
  line('#ffffffbd',3.4)
  c.setLineDash([])
  for(let i=0;i<path.length-1;i++){
    const p=path[i]
    if(i && Math.hypot(path[i+1].x-p.x,path[i+1].y-p.y)<9)continue
    halo(p.x,p.y,15,'#25ffe2aa')
    disk(p.x,p.y,i?3.2:5,'#edffff')
  }
  const p=path[0]
  c.beginPath();c.arc(p.x,p.y,9+Math.sin(t*4),0,tau);line('#4fffe299',1.6)
  if(trackLength(path)>=TRACK*.8){
    const u=t*2%1
    c.globalAlpha=1-u
    c.beginPath();c.arc(p.x,p.y,7+16*u,0,tau);line('#ff956e',3.5)
    c.globalAlpha=1
    disk(p.x,p.y,6,'#ff956e')
  }
  c.restore()
}
function ship(g,t){
  c.save()
  c.translate(g.ship.x,g.ship.y)
  halo(0,0,47,'#00ffe054')
  if(g.shield>0){
    disk(0,0,27,'#133551ad')
    line('#82e7ff55',2)
    c.beginPath()
    c.arc(0,0,27,-tau/4,tau*(g.shield/g.protection-.25))
    line(g.shield<.55?'#ffbc66':'#9cefff',3.8)
  }
  c.rotate(g.angle)
  const flame=(g.moving?33:23)+Math.sin(t*36)*3
  shape('#12ffdfa3',-7,-6,-flame,0,-7,6)
  shape('#efffff',-8,-3,-flame*.82,0,-8,3)
  c.shadowColor='#12ffd9';c.shadowBlur=12
  shape('#18f9da',22,0,-15,-17,-10,0,-15,17)
  c.shadowBlur=0
  line('#032232',2)
  shape('#eeffff',21,0,-14,-15,-6,-3,-6,3,-14,15)
  shape('#13cfc7',18,0,-10,12,-4,3)
  shape('#083547',10,0,-9,-6,-6,0,-9,6)
  shape('#6bffed',5,0,-4,-2,-4,2)
  c.restore()
}
function alien(e,t){
  c.save()
  c.translate(e.x,e.y)
  if(e.age<0){
    c.setLineDash([5,4])
    c.beginPath();c.arc(0,0,19-e.age*20,0,tau);line(pink,2)
    c.setLineDash([])
    c.globalAlpha=.4
  }
  const beat=t*3+e.x*.03+e.y*.02
  halo(0,0,41+3*Math.sin(beat),'#ff264542')
  c.rotate(.11*Math.sin(beat))
  for(let side of [1,-1]){
    c.save();c.scale(side,1)
    shape('#ff345b',9,-6,19,-10,17,4,10,10)
    shape('#ff9188',11,-6,19,-10,16,-5)
    shape('#ef2151',6,8,12,6,14,15)
    c.restore()
  }
  c.shadowColor='#ff2459';c.shadowBlur=9
  shape('#ff405e',0,-17,13,-7,12,6,0,16,-12,6,-13,-7)
  c.shadowBlur=0
  shape('#ff7979',0,-17,13,-7,0,-10,-13,-7)
  shape('#ba163e',-12,6,0,11,12,6,0,16)
  shape('#330e2c',-11,-5,0,-2,11,-5,9,4,0,9,-9,4)
  c.shadowColor='#ff7d63';c.shadowBlur=4
  shape('#fff2ad',-8,-2,-2,0,-2,4,-7,2)
  shape('#fff2ad',8,-2,2,0,2,4,7,2)
  c.restore()
}
// The original vector sprite varies only with sin(beat). Bake 33 poses,
// including shadows and the pulsing halo, at the current backing resolution.
const sheet=document.createElement('canvas'), tile=92, poses=33
let tilePixels=0
function prepareSprites(){
  const pixels=Math.ceil(tile*canvas.width/W)
  if(tilePixels===pixels)return
  tilePixels=pixels
  sheet.width=6*pixels
  sheet.height=6*pixels
  const screen=c
  try{
    c=sheet.getContext('2d')
    for(let i=0;i<poses;i++){
      c.setTransform(pixels/tile,0,0,pixels/tile,(i%6+.5)*pixels,(Math.floor(i/6)+.5)*pixels)
      alien({x:0,y:0,age:0},Math.asin(i/16-1)/3)
    }
  }finally{c=screen}
}
let compact=false
export function compactView(value){compact=value}
function sprite(e,t){
  const i=Math.round(16+16*Math.sin(t*3+e.x*.03+e.y*.02))
  const size=compact?29:tile
  c.drawImage(sheet,i%6*tilePixels,Math.floor(i/6)*tilePixels,tilePixels,tilePixels,
    e.x-size/2,e.y-size/2,size,size)
}
function effect(f){
  const u=f.age/f.life, hurt=f.type==='hurt'
  c.save()
  if(!hurt){
    if(f.echo){
      trace(f.echo);c.closePath()
      c.globalAlpha=Math.max(0,1-u*2)
      c.fillStyle='#bc8cff50'
      c.fill();line('#d4afff',3)
    }
    trace(f.poly);c.closePath()
    c.globalAlpha=Math.max(0,1-u*2)
    c.fillStyle=f.caught.length?'#25ffda55':'#83b9dc30'
    c.fill()
    line(f.caught.length?aqua:'#90afd1',3)
  }else{
    c.globalAlpha=Math.max(0,1-u*3)
    c.fillStyle='#ff224435';c.fillRect(0,0,W,H)
    c.strokeStyle=pink;c.lineWidth=14;c.strokeRect(0,0,W,H)
  }
  // Only decorative sparks are sampled. All enclosed entities were hit.
  const targets=hurt?[f.at]:f.caught
  const stride=Math.max(1,Math.ceil(targets.length/10))
  for(let j=0;j<targets.length;j+=stride){
    const p=targets[j]
    c.save()
    c.translate(p.x,p.y)
    c.globalAlpha=1-u
    c.beginPath();c.arc(0,0,15+40*u,0,tau);line(hurt?pink:aqua,3*(1-u))
    for(let i=0;i<16;i++){
      c.rotate(2.4)
      c.fillStyle=i%2?pink:'#fff3ad'
      c.fillRect(10+(1-(1-u)**3)*(18+(i*13)%41),0,9*(1-u),3)
    }
    c.restore()
  }
  c.globalAlpha=Math.min(1,2*(1-u))
  const p=hurt?f.at:f.poly[0]
  const msg=hurt?'−1 ♥':f.caught.length?'+'+f.caught.length+(f.heal?'  +1 ♥':''):'空圈'
  c.font='bold 19px "Microsoft YaHei",sans-serif'
  c.textAlign='center'
  const ink=hurt?'#ff8796':f.caught.length?aqua:'#c2d4ef'
  const w=c.measureText(msg).width+28
  const x=Math.max(w/2+10,Math.min(W-w/2-10,p.x))
  const y=p.y<125?p.y+49+28*u:p.y-45-30*u
  c.beginPath()
  c.roundRect(x-w/2,y-18,w,34,12)
  c.fillStyle='#05162bea';c.fill()
  line(ink,1.2)
  c.fillStyle=ink
  c.fillText(msg,x,y+6)
  c.restore()
}

const violet='#c2a1ff', ice='#68e4ff', orange='#ffb96e'
function circle(p,r,color,width=2){
  c.beginPath();c.arc(p.x,p.y,r,0,tau);line(color,width)
}
function tacticalLayer(g,t){
  c.save()
  if(g.style==='mirror'){
    // Only draw the mirrored suffix that can actually close.
    let left=MIRROR
    const ghost=reflect(g.ship,g.axis)
    c.beginPath();c.moveTo(ghost.x,ghost.y)
    for(let i=g.path.length-2;i>=0;i--){
      const a=reflect(g.path[i+1],g.axis), b=reflect(g.path[i],g.axis)
      const d=Math.hypot(b.x-a.x,b.y-a.y)
      const k=Math.min(1,left/(d||1))
      c.lineTo(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k)
      left-=d
      if(left<=0)break
    }
    c.setLineDash([8,6])
    line('#bfa0ffcc',3)
    c.setLineDash([])
    c.save()
    c.translate(ghost.x,ghost.y)
    c.scale(g.axis===1?1:-1,g.axis===0?1:-1)
    c.rotate(g.angle)
    halo(0,0,26,'#af6dff77')
    shape('#c2a1ff40',16,0,-11,-11,-7,0,-11,11)
    line(violet,1.8)
    c.restore()
  }
  if(g.anchor){
    const a=g.anchor
    c.setLineDash([4,6])
    trace([a,g.ship]);line(ice,2)
    c.setLineDash([])
    halo(a.x,a.y,25,'#56e3ff80')
    circle(a,13,ice)
    disk(a.x,a.y,5,ice)
  }
  if(g.beacon){
    const a=g.beacon
    halo(a.x,a.y,90,'#ffbb5036')
    c.setLineDash([5,9])
    circle(a,SIGNAL,'#ffb96e80',1.4)
    c.setLineDash([])
    if(g.enemies.length<64)for(const e of g.enemies){
      if(e.age<0 || Math.hypot(e.x-a.x,e.y-a.y)>SIGNAL)continue
      trace([e,a]);line('#ffbb6540',1.3)
    }
    const u=(t*1.5)%1
    c.globalAlpha=1-u
    circle(a,15+u*62,orange)
    c.globalAlpha=1
    disk(a.x,a.y,17,'#3d2d21')
    c.beginPath()
    c.arc(a.x,a.y,17,-tau/4,tau*((a.until-g.time)/LURE_TIME-.25))
    line(orange,3)
    shape(orange,a.x-8,a.y,a.x,a.y-10,a.x+8,a.y,a.x,a.y+10)
  }
  c.restore()
}

export function draw(g,t){
  invalid=false
  c.resetTransform()
  c.drawImage(bg,0,0)
  c.scale(canvas.width/W,canvas.height/H)
  for(let i=0;i<35;i++){
    const x=(87.234*i+25)%W,y=(i*189.58+H-(t*6)%H)%H
    c.globalAlpha=.46+.4*Math.sin(i+t*2)
    disk(x,y,1.4,'#81d6ff')
  }
  c.globalAlpha=1
  const cached=g.enemies.length>=64
  if(cached){
    prepareSprites()
    drawEnemies(g,true,t)
    // Keep all tactical cues in front of dense, overlapping sprites.
    c.fillStyle=compact?'#060c2245':'#060c228a'
    c.fillRect(0,0,W,H)
    circle(g.ship,22,'#e7ffffab',1.5)
  }
  tacticalLayer(g,t)
  trail(g,t)
  if(g.phase==='ready'){
    c.save();c.translate(g.ship.x,g.ship.y)
    for(let i=0;i<3;i++){
      const y=32+i*17
      c.globalAlpha=.6+.4*Math.cos(t*5-i*1.55)
      shape(aqua,-9,y,0,y+5,9,y,9,y+5,0,y+11,-9,y+5)
    }
    c.restore()
  }
  if(!cached)drawEnemies(g,false,t)
  for(const f of g.effects)effect(f)
  ship(g,t)
}
function drawEnemies(g,cached,t){
  for(const e of g.enemies){
    if(cached && e.age>=0)sprite(e,t)
    else alien(e,t)
  }
}