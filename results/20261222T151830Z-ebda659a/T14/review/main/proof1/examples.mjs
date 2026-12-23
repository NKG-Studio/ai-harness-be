import fs from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const info=JSON.parse(fs.readFileSync('proof1/inventory.json'))
const verify=()=>info.initial.every(({path,sha256})=>[path,...(/^(public|private)/.test(path)?[info.work+'/'+path]:[])].every(f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex')===sha256))
assert.ok(verify())
const {createBoard:old}=await import('../'+info.work+'/public/before.mjs')
const {createBoard:current}=await import('../'+info.work+'/public/after.mjs')
const r=(runId,driverId,timeMs,penaltyMs=0,carClass='stock',trackId='port')=>({runId,driverId,timeMs,penaltyMs,carClass,trackId})
const a=[r(63,8,54000),r(42,0,56000)], b=[r(30,8,50000),r(20,0,51000)]
// 每个 read 后的两个数组分别为预期、候选 top 的 runId。最后两项为 self 的 runId 及名次。
const cases={
OMP:[
 [[r(63,8,55000),a[1],r(19,8,54000,0,'pro')],[[[8,1,'stock'],[63],[42],[63,1],null]]],
 [a,[[[8,1],[63],[63],[63,1],[63,1]],63,[[8,1],[42],[63],null,[63,1]],[[8,1,'stock'],[42],[63],null,[63,1]]]],
 [[r(63,8,60000),r(42,0,54000,1000),r(19,8,55000)],[[[0,2],[42,19],[19,42],[42,1],[42,2]],[[0,1,'stock'],[42],[19],[42,1],null]]],
 [a,[[0,1],[0,1,null],[0,1,'stock']].map(q=>[q,[63],[63],[42,2],null])]
],
Codex:[
 [[b[0],r(20,8,49000,0,'pro'),r(10,0,51000)],[[[8],[20,10],[20,10],[20,1],[20,1]],[[8,1,'stock'],[30],[10],[30,1],null]]],
 [[...b,r(10,8,52000)],[[[8],[30,20],[30,20],[30,1],[30,1]],30,[[8],[20,10],[30,20],[10,2],[30,1]],[[8,10,'stock'],[20,10],[30,20],[10,2],[30,1]]]],
 [[r(30,8,52000),r(20,0,50000),r(10,8,49000,1000)],[[[0,1],[20],[10],[20,1],null],[[0,10,'stock'],[20,10],[10,20],[20,1],[20,2]]]],
 [b,[[0,1],[0,1,'stock']].map(q=>[q,[30],[30],[20,2],null])]
]}
for(const [id,suite] of Object.entries(cases)){
 const output={}
 for(const [i,[runs,ops]] of suite.entries()){
  const board=current(), refs=[old(),old()]
  const steps=[]
  for(const run of runs){
   assert.ok(run.runId>0 && run.driverId>=0 && run.timeMs>0 && run.penaltyMs>=0 && run.timeMs+run.penaltyMs<=3600000)
   assert.equal(runs.filter(x=>x.runId===run.runId).length,1)
   board.finish(run);refs[0].finish(run);if(run.carClass==='stock')refs[1].finish(run)
  }
  const row=(runId,rank)=>{const {driverId,timeMs,penaltyMs}=runs.find(r=>r.runId===runId);return {rank,driverId,runId,totalMs:timeMs+penaltyMs}}
  const result=(top,self)=>({top:top.map((n,j)=>row(n,j+1)),self:self?row(...self):null})
  for(const op of ops){
   if(typeof op==='number'){assert.ok(runs.some(r=>r.runId===op));for(const x of [board,...refs])x.revoke(op);steps.push({revoke:op});continue}
   const [q,et,at,es,as]=op
   const expected=refs[Number(q[2]==='stock')].read('port',q[0],q[1]),actual=board.read('port',...q)
   assert.deepEqual(expected,result(et,es));assert.deepEqual(actual,result(at,as))
   steps.push({read:['port',...q],expected,actual})
  }
  output['R'+(i+1)]={runs,steps}
 }
 fs.writeFileSync('proof1/'+id+'.json',JSON.stringify(output,null,2))
 console.log(id,Object.entries(output).map(([k,v])=>[k,v.steps.filter(s=>s.read).length+' reads verified']))
}
assert.ok(verify())