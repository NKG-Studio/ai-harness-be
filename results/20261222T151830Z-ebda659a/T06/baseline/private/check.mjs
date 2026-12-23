import {build,update,query} from './index.mjs'
import {data} from './driver.mjs'
import assert from 'node:assert/strict'
for(let k of ['uniform','dense','group'])for(let seed of [71,653]){
let {units,frames}=data(k,360,seed)
Object.assign(units[0],{x:0,y:0,r:5})
for(let i=1;i<=15;i+=2)Object.assign(units[i],{x:i===1?0:3,y:i===1?0:4})
frames.unshift([], [{...units[1],alive:false},{...units[3],x:8000}])
let idx=build(units)
for(let changes of frames){for(let u of changes)units[u.id]=u;update(idx,changes)
for(let u of units)if(u.alive){let d=v=>(v.x-u.x)**2+(v.y-u.y)**2
assert.deepEqual([...query(idx,u)],units.filter(v=>v.alive&&v.team!==u.team&&d(v)<=u.r*u.r).sort((a,b)=>d(a)-d(b)||a.id-b.id).slice(0,5).map(v=>v.id))}}}
console.log('OK')