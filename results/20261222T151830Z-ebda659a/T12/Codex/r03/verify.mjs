import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {initial,step,DT,inside,extend} from './game.mjs'
const {chromium}=createRequire(import.meta.url)('./runtime/playwright-core')

const path=[{x:10,y:10}]
const move=(x,y)=>extend(path,{x,y})
move(70,10)
move(40,10)
assert.deepEqual(path,[{x:10,y:10},{x:40,y:10}])
move(40,50)
move(30,50)
const loop=move(30,0)
assert.deepEqual(loop[0],{x:30,y:10})
assert(inside({x:35,y:20},loop))
assert(!inside({x:20,y:20},loop))
assert(inside({x:30,y:40},loop))
assert.deepEqual(path,[{x:30,y:10},{x:30,y:0}])
const concave=[[0,0],[9,0],[9,7],[5,3],[0,7]].map(([x,y])=>({x,y}))
assert(!inside({x:5,y:5},concave))
assert(inside({x:5,y:2},concave))

function simulate(sequence){
  let s=42
  const rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
  const g=initial(), keys=[]
  let tick=0
  for(const [code,n] of sequence){
    if(code)keys.push([tick*DT*1000,code,true])
    const dx=Number(code==='ArrowRight')-Number(code==='ArrowLeft')
    const dy=Number(code==='ArrowDown')-Number(code==='ArrowUp')
    for(let i=0;i<n;i++)step(g,dx,dy,rand)
    tick+=n
    if(code)keys.push([tick*DT*1000,code,false])
  }
  console.log(g.phase,g.score,g.hp,g.time.toFixed(2))
  return {g,keys}
}
const win=simulate([['ArrowDown',120],...Array(4).fill([['ArrowLeft',260],['ArrowUp',160],['ArrowRight',260],['ArrowDown',160]]).flat()])
const lose=simulate([['ArrowRight',20],[null,2400]])
assert.equal(win.g.phase,'won')
assert.equal(lose.g.phase,'lost')
assert.equal(lose.g.score,0)
for(const count of [0,1,4]){
  const g=initial()
  g.hp=2
  g.enemies=g.enemies.slice(0,count)
  g.enemies.forEach((e,i)=>{e.x=400+i*40;e.y=220})
  for(let i=0;i<55;i++)step(g,0,1,()=>0)
  assert.equal(g.score,count)
  assert.equal(g.hp,count===4?3:2)
}
console.log('Geometry and simulation passed')
const browser=await chromium.launch({channel:'chrome',args:['--disable-background-networking']})
try{
  const p=await browser.newPage({viewport:{width:1280,height:720}})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto('http://127.0.0.1:8071/')
  const status=s=>p.waitForFunction(s=>document.querySelector('#status').innerText===s,s,{timeout:50000})
  const score=async()=>Number(await p.innerText('#score'))
  await status('等待出击')
  await p.keyboard.down('ArrowDown')
  await p.waitForFunction(()=>document.querySelector('#score').innerText==='01')
  await p.keyboard.up('ArrowDown')
  await p.keyboard.press('p')
  await status('已暂停')
  const timer=await p.innerText('#timer')
  await p.waitForTimeout(1100)
  assert.equal(await p.innerText('#timer'),timer)
  await p.click('#again')
  await status('作战中')
  await p.keyboard.press('r')
  await status('等待出击')
  assert.equal(await score(),0)
  await p.click('#tip')
  await p.waitForFunction(()=>document.querySelector('#score').innerText==='01')
  await p.click('#restart')
  await p.keyboard.down('w')
  await status('作战中')
  await p.keyboard.up('w')
  console.log('Controls passed')
  for(const run of [win,lose]){
    await p.evaluate(keys=>window.replay(42,keys),run.keys)
    await status(run===win?'已完成':'已结束')
    assert.equal(await score(),run.g.score)
    assert.equal(await p.locator('#hearts svg:not(.off)').count(),run.g.hp)
    assert.equal(await p.innerText('#timer'),run===win?'00:29':'00:09')
    console.log(await p.innerText('h2'),await p.innerText('#timer'))
    await p.click('#again')
    await status('等待出击')
  }
  // Complete a perimeter lap, then check that the tail is already retracting.
  async function drive(turns){
    const keys=[]
    let at=0
    for(const [code,ms] of turns){
      keys.push([at,code,true],[at+=ms,code,false])
    }
    await p.evaluate(keys=>window.replay(42,keys),keys)
  }
  await drive([['ArrowDown',1200],['ArrowRight',1400],['ArrowUp',2150],
    ['ArrowLeft',4000],['ArrowDown',2150],['ArrowRight',3000]])
  await p.waitForFunction(()=>document.querySelector('#track').dataset.percent==='0')
  await p.waitForFunction(()=>document.querySelector('#timer').innerText==='00:14')
  assert.equal(await score(),1)
  assert.equal(await p.innerText('#track span'),'起点回收中')
  await drive([['ArrowDown',825],['ArrowLeft',1060],['ArrowUp',700],['ArrowRight',700],['ArrowDown',950]])
  await p.waitForSelector('#track.charged')
  await p.keyboard.press('p')
  await status('已暂停')
  assert(await p.isHidden('#track'))
  await p.click('#again')
  await p.waitForSelector('#track:not(.charged)')
  await p.click('#restart')
  assert(await p.isHidden('#track'))
  console.log('Perimeter, ring and meter passed')
  // Spend the tutorial point in each branch; planning must stop combat.
  await p.click('#tip')
  await p.waitForSelector('#build.available')
  await p.keyboard.press('g')
  await status('战术升级')
  const start=await p.innerText('#timer')
  await p.waitForTimeout(1100)
  assert.equal(await p.innerText('#timer'),start)
  await p.keyboard.press('1')
  await p.keyboard.press('2')
  assert.equal(await p.locator('#dock .owned').count(),1)
  await p.keyboard.press('g')
  await p.keyboard.press('q')
  await p.waitForSelector('#dock .active')
  assert.match(await p.innerText('#dock .active small'),/诱敌中/)
  await p.keyboard.press('r')
  assert.equal(await p.locator('#dock .owned').count(),0)
  await drive([['ArrowDown',600],['KeyG',100],['Digit2',100],['KeyG',100],['KeyE',50],
    ['ArrowLeft',550],['ArrowUp',510],['KeyE',100]])
  await p.waitForSelector('#dock .owned.active')
  await p.waitForFunction(()=>document.querySelector('#timer').innerText==='00:03')
  assert.equal(await p.innerText('#dock .owned small'),'设置锚点')
  console.log('Purchase, beacon, reset and anchor replay passed')
  // Spend both saved milestones after the first large loop, then freeze its state.
  const training=win.keys.filter(([ms])=>ms<8000)
  for(const [i,code] of ['KeyG','Digit1','Digit1','KeyG','KeyQ','KeyQ','KeyP'].entries()){
    const at=8050+100*i
    training.push([at,code,true],[at+50,code,false])
  }
  await p.evaluate(keys=>window.replay(42,keys),training)
  await status('已暂停')
  assert.equal(await score(),6)
  assert.equal(await p.innerText('#dock .owned b'),'Ⅱ')
  assert.match(await p.innerText('#dock .owned small'),/冷却/)
  assert.equal(await p.locator('#choices .known').count(),2)
  console.log('Rank II from two earned points passed')
  await p.click('#restart')
  await p.setViewportSize({width:390,height:844})
  const r=await p.locator('canvas').boundingBox()
  assert(r.width<=390 && r.height<=844)
  await p.mouse.move(r.x+615*r.width/960,r.y+247*r.height/540)
  await p.mouse.down()
  await p.mouse.move(r.x+615*r.width/960,r.y+415*r.height/540)
  await p.waitForFunction(()=>document.querySelector('#score').innerText==='01')
  await p.mouse.up()
  await p.click('#build')
  await p.click('#choices article:last-child button')
  await p.click('#back')
  await p.click('#dock .owned')
  assert.match(await p.innerText('#dock .owned small'),/上下/)
  await p.click('#audio')
  assert.equal(await p.getAttribute('#audio','aria-pressed'),'false')
  await p.evaluate(()=>window.replay(7,[[0,'ArrowDown',true],[560,'ArrowDown',false],[600,'KeyP',true],[610,'KeyP',false]]))
  await status('已暂停')
  assert.equal(await score(),1)
  assert.deepEqual(errors,[])
  console.log('Chrome passed')
}finally{await browser.close()}