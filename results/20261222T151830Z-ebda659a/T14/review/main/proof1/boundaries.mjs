import fs from 'node:fs'
import assert from 'node:assert/strict'
const {work}=JSON.parse(fs.readFileSync('proof1/inventory.json'))
const {createBoard}=await import('../'+work+'/public/after.mjs')
const r=(runId,driverId,timeMs,trackId='port',carClass='stock')=>({runId,driverId,timeMs,trackId,carClass,penaltyMs:0})
const a=r(90,0,50000),b=r(3,1,50000),c=r(1,0,52000),d=r(5,1,55000,'hill'),e=r(2,1,55000),f=r(8,0,49000,'port','pro')
const q=['port',0],stock=[...q,1,'stock']
const results={}
function test(label,ops){
 const board=createBoard(), log=[]
 for(const op of ops){
  if(typeof op==='number'){board.revoke(op);log.push({revoke:op})}
  else if(!Array.isArray(op)){board.finish(op);log.push({finish:op})}
  else{
   const [read,expectedIds,expectedRank,observedIds=expectedIds,observedRank=expectedRank]=op, actual=board.read(...read)
   assert.deepEqual(actual.top.map(x=>x.runId),observedIds)
   assert.equal(actual.self?.rank??null,observedRank)
   log.push({read,expectedIds,expectedRank,actual})
  }
 }
 results[label]=log
}
test('R1-直接读车型榜',[a,f,[stock,[90],1,[],null],[q,[8],1]])
test('R2-未读先撤销',[a,c,90,[q,[1],1]])
test('R2-异赛道和同赛道写入',[a,c,[q,[90],1],90,d,[q,[1],1,[90],1],e,[q,[1,2],1]])
test('R3-首次同分和同人重复同分',[a,b,r(2,0,50000),[q,[90,3],1]])
test('R4-边界及未参赛',[a,b,[[...q,1],[90],1],[['port',1,2,null],[90,3],2],[['port',9,2],[90,3],null]])
fs.writeFileSync('proof1/boundaries.json',JSON.stringify(results,null,2))
console.log(Object.keys(results))