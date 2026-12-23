'use strict';
// Run from the project directory. Offline validation only. The HTTP server
// serves neither the reference nor the exported frames.
const {chromium}=require('./runtime/playwright-core');
const server=require('./server.cjs');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const times=[0,120,280,440,560,720,960,1200];
const png=data=>Buffer.from(data.split(',')[1],'base64');

async function verify(browser){
  const p=await browser.newPage({viewport:{width:1100,height:720}});
  const errors=[], requests=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>requests.push(new URL(r.url()).pathname));
  await p.goto('http://127.0.0.1:'+server.address().port+'/');
  const frames=await p.evaluate(async times=>{
    const c=document.getElementById('effect');
    if(c.width!==320||c.height!==320)throw Error('canvas dimensions');
    const out=document.createElement('canvas');out.width=1280;out.height=640;
    const g=out.getContext('2d');
    const originals=times.map((t,i)=>{
      renderAt(t);
      g.drawImage(c,320*(i%4),320*(i>>2));
      return c.toDataURL();
    });
    const grid=out.toDataURL();
    renderAt(440,114,186,.72);
    const example=c.toDataURL();
    await new Promise(r=>setTimeout(r,120));
    if(c.toDataURL()!==example)throw Error('auto-play still running');
    for(const i of [7,3,1,5,0,2,6,4]){
      renderAt(times[i],160,170,1);
      if(originals[i]!==c.toDataURL())throw Error('repeat '+times[i]);
      if(i===0||i===7){
        const d=c.getContext('2d').getImageData(0,0,320,320).data;
        if(!d.every((v,j)=>v===[9,16,32,255][j%4]))throw Error('background');
      }
    }
    renderAt(440,114,186,.72);
    if(c.toDataURL()!==example||example===originals[3])throw Error('transform');
    return {grid,example};
  },times);
  fs.writeFileSync('rendered.png',png(frames.grid));
  fs.writeFileSync('example.png',png(frames.example));
  console.log('Chrome',browser.version(),'repeat, pause, dimensions, background OK');
  await p.click('#reset');
  await p.click('[data-time="560"]');
  assert.equal(await p.inputValue('#time'),'560');
  await p.locator('#time').press('ArrowRight');
  assert.equal(await p.inputValue('#time'),'561');
  const box=await p.locator('#effect').boundingBox();
  await p.mouse.move(box.x+160,box.y+170);
  await p.mouse.down();await p.mouse.move(box.x+114,box.y+186);await p.mouse.up();
  assert.equal(await p.inputValue('#x'),'114');
  assert.equal(await p.inputValue('#y'),'186');
  await p.locator('#scale').press('ArrowRight');
  assert.equal(await p.inputValue('#scale'),'1.01');
  await p.click('#reset');
  for(const value of ['.5','1','2']){
    await p.selectOption('#speed',value);
    const result=await p.evaluate(async ()=>{
      const btn=document.querySelector('#play'),time=document.querySelector('#time');
      document.querySelector('#loop').checked=false;
      const start=performance.now();
      document.querySelector('#restart').click();
      let count=0,now;
      do {
        now=await new Promise(requestAnimationFrame);count++;
        if(now-start>5000)throw Error('playback timeout');
      }while(+time.value<1200);
      return {elapsed:Math.round(now-start),frames:count};
    });
    console.log(value+'x',result);
    assert(Math.abs(result.elapsed-1200/Number(value))<120);
  }
  const result=await p.evaluate(()=>{
    const ctx=document.querySelector('#effect').getContext('2d'),samples=[];
    for(let i=0;i<270;i++){
      const start=performance.now();
      renderAt(1+(i*83)%1199);
      ctx.getImageData(160,170,1,1);
      if(i>=30)samples.push(performance.now()-start);
    }
    samples.sort((a,b)=>a-b);
    return {count:samples.length,mean:samples.reduce((a,b)=>a+b)/samples.length,p95:samples[227]};
  });
  console.log('renderAt + readback (ms)',result,'requests',requests);
  assert.deepEqual(errors,[]);
  assert.deepEqual(requests,['/','/effect.js']);
  await p.close();

  // Isolated blank page for offline comparison after closing the application.
  const compare=await browser.newPage();
  const stats=await compare.evaluate(async ({ref,actual,times})=>{
    const c=document.createElement('canvas');c.width=1280;c.height=640;
    const g=c.getContext('2d',{willReadFrequently:true});
    async function decode(src){
      const im=new Image();im.src=src;await im.decode();
      g.drawImage(im,0,0);
      return times.map((_,i)=>g.getImageData(320*(i%4),320*(i>>2),320,320).data);
    }
    const a=await decode(ref),b=await decode(actual);
    return times.map((ms,i)=>{
      let sum=0,squared=0;
      for(let j=0;j<a[i].length;j++)if(j%4!==3){
        const diff=a[i][j]-b[i][j];sum+=Math.abs(diff);squared+=diff*diff;
      }
      const n=320*320*3;
      return {ms,MAE:+(sum/n).toFixed(3),RMSE:+Math.sqrt(squared/n).toFixed(3)};
    });
  },{ref:'data:image/png;base64,'+fs.readFileSync('tide.png').toString('base64'),actual:frames.grid,times});
  console.table(stats);
}
(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  let browser;
  try{
    browser=await chromium.launch({channel:'chrome',headless:true});
    await verify(browser);
  } finally {
    await browser?.close();server.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
