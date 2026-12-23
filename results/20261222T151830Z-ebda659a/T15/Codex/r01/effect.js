'use strict';
(() => {
  const canvas = document.querySelector('#effect');
  const ctx = canvas.getContext('2d',{alpha:false,willReadFrequently:true});
  const pi=Math.PI, deg=pi/180;
  const pad=48, size=320+2*pad, aa=3;
  function buffer(n) {
    const c=document.createElement('canvas');
    c.width=c.height=n;
    return c.getContext('2d',{willReadFrequently:true});
  }
  const ink=buffer(size*aa), light=buffer(size), diffuse=buffer(size/2);
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const smooth=x=>(x=clamp(x),x*x*(3-2*x));
  // Monotone cubic interpolation. Reverse direction only at an authored extremum.
  function curve(times,values) {
    const slope=times.slice(1).map((t,i)=>(values[i+1]-values[i])/(t-times[i]));
    const tangent=times.map((_,i)=>{
      const a=slope[i-1]??slope[0], b=slope[i]??slope.at(-1);
      return a*b>0?2*a*b/(a+b):0;
    });
    return t=>{
      let i=0;
      while(i<times.length-2 && times[i+1]<t)i++;
      const dt=times[i+1]-times[i],u=clamp((t-times[i])/dt);
      return values[i]+(values[i+1]-values[i])*smooth(u)
        +dt*u*(1-u)*((1-u)*tangent[i]-u*tangent[i+1]);
    };
  }
  const keys=[0,120,280,440,560,720,960,1200];
  const radius=curve(keys,[10,36.25,63.35,84,102.15,117.07,128.35,135]);
  const height=curve([0,120,220,280,360,440,560,720,960,1200],[0,20,35,58,116,153,87,35,33,28]);
  const brightness=curve([0,80,120,280,440,560,720,960,1200],[0,.8,.9,1.28,1.26,1.24,.907,.464,0]);
  const spread=curve([0,120,280,370,440,560,720,960,1200],[1.26,1,.541,.31,.45,.674,.974,1.42,1.74]);
  const trail=curve([0,120,280,370,440,560,720,960,1200],[.18,.16,.07,0,-.34,-.38,-.19,-.065,0]);
  // Polar emitter layout. The sign of the size chooses amber or cyan.
  const sparks=[
    [32,55.5,-.81],[36.3,86,1.46],[43,91,1.7],[50,61,1.5],[52,65,1.05],
    [97.5,50.5,-.83],[122,64.5,-1],[123.7,87.5,1.48],[124,56.3,-1.55],[127,51.4,1],
    [133.8,65.8,.8],[136,72.9,-1.25],[146.3,70,1],[148.5,73.3,1],[150.4,84.5,.78],
    [157.2,89,1.34],[187.8,63.6,.75],[191.3,89.5,-1.45],[203.3,79.5,.81],[226.7,81.3,.9],
    [229.9,63.9,1.14],[235.5,54.2,1.3],[253.8,69.8,1],[266.5,54.8,-1.44],
    [294.5,79.7,.82],[298.7,73,1.25],[301.2,80.3,-1.6],[301.5,63.2,1.85],
    [315.6,69.5,-1.4],[318.8,59.2,1],[321.6,83.1,1.64],[327.3,73.1,-.8],
    [335.2,58.4,.89],[339.8,90.9,-1.31],[355.4,79.6,-1.37]
  ].map(([a,d,s])=>[d*Math.cos(a*deg),d*Math.sin(a*deg),s]);

  const cyan='#26daff',blue='#3379f8',gold='#ffc768';
  function stroke(color,width) {
    ink.strokeStyle=color;
    ink.lineWidth=width;
    ink.stroke();
  }
  function dot(x,y,r,color) {
    ink.beginPath(); ink.arc(x,y,r,0,pi*2);
    ink.fillStyle=color; ink.fill();
  }
  function particles(t){
    const r=spread(t),tail=r*(1+trail(t));
    for(const [x,y,s] of sparks){
      const color=s>0?cyan:gold;
      ink.beginPath();ink.moveTo(x*tail,y*tail);ink.lineTo(x*r,y*r);
      stroke(s>0?'#1b80aa':'#a67d44',.55);
      dot(x*r,y*r,Math.abs(s),color);
    }
  }
  function arc(r,a,b,color,w){
    ink.beginPath();ink.arc(0,0,r,a,b);stroke(color,w);
  }
  function dial(t){
    const r=radius(t);
    for(let i=0;i<3;i++){
      const a=t*.00625+i*2*pi/3, end=a+1.62;
      arc(r*.94,a,a+1.15,blue,1.24);
      arc(r,a,end,cyan,2.12);
      arc(r*1.06,a,a+.52,gold,1.35);
      for(const theta of [a+1.78,a+1.855,a+1.93]){
        const u=Math.cos(theta),v=Math.sin(theta);
        ink.beginPath();ink.moveTo((r-3)*u,(r-3)*v);ink.lineTo((r+3)*u,(r+3)*v);
        stroke(gold,1.4);
      }
      dot(r*Math.cos(end),r*Math.sin(end),2.65,'#f8ffff');
    }
  }
  function orbit(rx,ry,y,angle,color,width,from=0,to=2*pi){
    ink.beginPath();ink.ellipse(0,y,rx,ry,angle,from,to);stroke(color,width);
  }
  function tides(t){
    if(t<370){
      const a=t*.00547, rx=39.5-(t-120)*.0625;
      ink.globalAlpha=1-smooth((t-275)/95);
      orbit(rx,rx*.38,0,a,cyan,1.24);
      orbit(rx,rx*.38,0,a-pi/2,gold,1.32);
    }
    const grow=smooth((t-280)/155), rx=30+87.1*grow;
    ink.globalAlpha=grow;
    orbit(rx,11+19.62*grow,26.4*grow,0,blue,1.17);
    ink.globalCompositeOperation='source-over';
    orbit(rx,11+19.62*grow,26.4*grow,0,cyan,2.52,.28,pi-.51);
    ink.globalCompositeOperation='lighter';
    ink.globalAlpha=1;
  }
  function star(t){
    const h=height(t), w=h*.608, k=Math.min(h*.36,7.1+Math.max(0,h-35)*.069);
    function layer(f,j,color){
      ink.beginPath();
      ink.moveTo(0,-h*f);
      ink.lineTo(j,-j);ink.lineTo(w*f,0);ink.lineTo(j,j);ink.lineTo(0,h*.7*f);
      ink.lineTo(-j,j);ink.lineTo(-w*f,0);ink.lineTo(-j,-j);ink.closePath();
      ink.fillStyle=color;ink.fill();
    }
    ink.globalCompositeOperation='source-over';
    layer(1,k,'#397bde');
    layer(.88,k*.72,'#43c4ff');
    layer(.8,k*.15,'#ffffff');
    ink.globalCompositeOperation='lighter';
  }
  function draw(t,x,y,scale){
    ctx.fillStyle='#091020';ctx.fillRect(0,0,320,320);
    if(t===0||t===1200||scale<=0)return;
    // Supersample strokes with overscan so the bloom survives clipping at the edges.
    ink.clearRect(0,0,size*aa,size*aa);
    ink.save();
    ink.setTransform(aa*scale,0,0,aa*scale,aa*(pad+x+.14*scale),aa*(pad+y+.14*scale));
    ink.globalCompositeOperation='lighter';
    particles(t); dial(t); tides(t); star(t);
    ink.restore();
    light.globalCompositeOperation='copy';
    light.imageSmoothingQuality='high';
    light.drawImage(ink.canvas,0,0,size,size);
    diffuse.globalCompositeOperation='copy';
    diffuse.drawImage(light.canvas,0,0,size/2,size/2);
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    function expose(source,blur,power){
      ctx.globalAlpha=clamp(brightness(t)*power);
      ctx.filter=blur?'blur('+blur*scale+'px)':'none';
      ctx.drawImage(source.canvas,-pad,-pad,size,size);
    }
    // Add distant haze, the blue halo, near glow and sharp linework in sRGB.
    expose(diffuse,13,.86);
    expose(diffuse,5.5,.65);
    expose(light,2,.77);
    expose(light,0,.9);
    ctx.restore();
  }
  // Playback and manual sampling share a single local clock.
  const el=id=>document.getElementById(id);
  let ms=0, x=160,y=170,scale=1,speed=1,playing=false,previous=0,request=0;
  function show(){
    draw(ms,x,y,scale);
    el('time').value=ms;
    el('clock').textContent=Math.round(ms)+' ms';
    el('time').style.setProperty('--p',ms/12+'%');
  }
  function sync(){
    for(const [id,value] of Object.entries({x,y,scale})){
      el(id).value=value;
      el(id+'Val').textContent=id==='scale'?value.toFixed(2)+'×':value;
    }
  }
  function pause(){
    playing=false;cancelAnimationFrame(request);
    el('play').textContent='播放'; el('play').setAttribute('aria-label','播放');
  }
  function tick(now){
    if(!playing)return;
    ms+=Math.max(0,now-previous)*speed;previous=now;
    if(ms>=1200){
      if(el('loop').checked)ms%=1200;
      else {ms=1200;pause()}
    }
    show();
    if(playing)request=requestAnimationFrame(tick);
  }
  function play(){
    if(playing)return;
    if(ms>=1200)ms=0;
    previous=performance.now();playing=true;
    el('play').textContent='暂停';el('play').setAttribute('aria-label','暂停');
    request=requestAnimationFrame(tick);
  }
  window.renderAt=(time,x0=160,y0=170,s=1)=>{
    pause();ms=clamp(time,0,1200);x=x0;y=y0;scale=s;
    show();sync();
  };
  el('play').onclick=()=>playing?pause():play();
  el('restart').onclick=()=>{pause();ms=0;show();play()};
  el('time').oninput=e=>{pause();ms=+e.target.value;show()};
  for(const id of ['x','y','scale'])el(id).oninput=()=>{
    x=+el('x').value;y=+el('y').value;scale=+el('scale').value;sync();show();
  };
  el('reset').onclick=()=>{x=160;y=170;scale=1;sync();show()};
  el('speed').onchange=e=>speed=+e.target.value;
  for(const btn of document.querySelectorAll('[data-time]'))
    btn.onclick=()=>window.renderAt(+btn.dataset.time,x,y,scale);
  function move(e){
    const box=canvas.getBoundingClientRect();
    x=clamp(Math.round((e.clientX-box.left)*320/box.width),0,320);
    y=clamp(Math.round((e.clientY-box.top)*320/box.height),0,320);
    sync();show();
  }
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);move(e)};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))move(e)};
  sync();show();play();
})();
