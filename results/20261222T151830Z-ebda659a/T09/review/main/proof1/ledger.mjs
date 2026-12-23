import fs from 'node:fs'
import assert from 'node:assert/strict'
const raw=fs.readFileSync('private/old.json','utf8')
for(const id of ['Codex','OMP']){
 const mod=n=>import('../'+id+'-copy/'+n+'.mjs')
 const {load,save}=await mod('storage'), {count,grant,change,use,split,merge,useBatch}=await mod('inventory'), {buy,sell,sellBatch}=await mod('shop'), {equip,remove}=await mod('equipment'), {ready}=await mod('quest')
 const results=[],eq=assert.deepStrictEqual, line=(uid,qty=1)=>({uid,qty}), all=s=>s.items.concat(s.weapon?[s.weapon]:[]), ledger=s=>({potion:count(s,101),bag:count(s,201),worn:s.weapon?.uid,gold:s.gold,swords:all(s).filter(x=>x.id===201)})
 function check(name,fn){
  try{const evidence=fn();results.push({name,pass:true,evidence})}
  catch(e){results.push({name,pass:false,error:e.message})}
 }
 function reject(s,fn){
  const before=structuredClone(s)
  let reason
  try{fn()}catch(e){reason=e.message}
  eq(s,before);assert(reason);return {reason,unchanged:true}
 }
 const empty=()=>load(JSON.stringify({version:1,items:{},gold:100}))
 function add(s,k,n,meta){grant(s,k,n,meta);return s.items.at(-1).uid}
 const row=(s,u)=>s.items.find(i=>i.uid===u)
 function round(s){
  let a=s
  for(let i=0;i<20;i++){a=load(save(a));eq(a,s)}
 }
 check('1a private/old.json: 117,5+1,47; deterministic v1 and 20 v2 cycles',()=>{
  const s=load(raw),l=ledger(s)
  eq([l.potion,l.bag,l.swords.length,l.gold],[117,5,6,47]);eq(s.weapon.id,201)
  eq(new Set(all(s).map(i=>i.uid)).size,all(s).length)
  assert(l.swords.every(x=>x.qty===1&&x.affixes.length))
  eq(s.items.filter(x=>x.id===101).map(x=>x.qty),[...Array(11).fill(10),7])
  const rng=Math.random
  try{Math.random=()=>{throw Error('unexpected roll')};eq(load(raw),s);round(s)}finally{Math.random=rng}
  return l
 })
 check('1b sell 201; 5 total,52; exact remaining records, 20 reloads',()=>{
  const s=load(raw), before=ledger(s);sell(s,201);const l=ledger(s)
  eq([l.potion,l.bag,l.swords.length,l.gold,l.worn],[117,4,5,52,before.worn])
  eq(l.swords,before.swords.slice(1));round(s);return l
 })
 check('1c old calls, missing counts, quest threshold,跨堆、空槽与余额',()=>{
  const s=empty();eq(count(s,201),0);remove(s);change(s,101,23);use(s,20);eq(ready(s),true);use(s);eq(ready(s),false);change(s,101,-2);change(s,101,0)
  buy(s,201);equip(s);equip(s);eq(count(s,'201'),0);remove(s);remove(s);eq(count(s,201),1);sell(s,201);eq(s.gold,95)
  return [()=>change(s,101,-1),()=>buy(s,101,10),()=>buy(s,999),()=>use(s),()=>equip(s)].map(f=>reject(s,f))
 })
 check('2a two new rolls; selected equip, remove and exact sale',()=>{
  const s=empty(),rng=Math.random;let calls=0
  try{Math.random=()=>[0,.1,.8,.99][calls++];buy(s,201,2)}finally{Math.random=rng}
  const [a,b]=structuredClone(s.items);assert.notDeepEqual(a.affixes,b.affixes);assert.notEqual(a.uid,b.uid)
  equip(s,b.uid);eq(s.weapon,b);eq(s.items,[a]);round(s);remove(s);eq(row(s,b.uid),b);sellBatch(s,[line(b.uid)]);eq(s.items,[a]);eq(s.gold,85);return {a,b,calls}
 })
 check('2b 10/5 caps, auto-fill, split, partial/full merge, incompatible targets',()=>{
  const s=empty(),t=4000000000000,m={expiresAt:t,boundTo:'hero'}
  grant(s,101,8,m);grant(s,101,5,m);grant(s,102,6,m)
  eq(s.items.map(x=>x.qty),[10,3,5,1])
  const [a,b,c,d]=s.items.map(x=>x.uid),e=add(s,101,1,{...m,boundTo:'other'}),f=add(s,101,1,{...m,expiresAt:t+1})
  eq(s.items.length,6)
  const g=split(s,a,4);eq(row(s,g),{...row(s,a),uid:g,qty:4});merge(s,g,a,1);eq(row(s,g).qty,3);merge(s,g,a);eq(row(s,a).qty,10);eq(row(s,g),undefined)
  const blocked=[a,b,d,e,f].map(x=>reject(s,()=>merge(s,b,x,1)))
  eq(count(s,101),15);eq(count(s,102),6);round(s);return {items:s.items,blocked}
 })
 check('2c private mixed sale and mixed use; late invalid lines with occupied slot',()=>{
  const s=load(raw),p=s.items[0].uid,w=s.items.find(x=>x.id===201).uid,b=add(s,201,1,{boundTo:'hero'}),x=add(s,101,1,{expiresAt:1}),o=add(s,101,1,{boundTo:'other'})
  const blocked={}
  for(const [key,fn,lines] of [['bound',sellBatch,[line(w),line(b)]],['expired',useBatch,[line(p,4),line(x)]],['foreign',useBatch,[line(p),line(o)]],['worn',sellBatch,[line(w),line(s.weapon.uid)]],['weapon',useBatch,[line(p),line(w)]]]) blocked[key]=reject(s,()=>fn(s,lines))
  for(const fn of [sellBatch,useBatch])for(const lines of [[],[line(p),line(p)],[line(p),line('missing')],...[0,-1,0.5,NaN,Infinity,8].map(q=>[line(p),line(s.items[11].uid,q)])])reject(s,()=>fn(s,lines))
  round(s);return {blocked,additionalRejections:18,after:ledger(s)}
 })
 check('2d exact expiry, foreign and self binding, successful multi-stack use and sale',()=>{
  const s=empty(),time=1234567,a=add(s,201,1,{expiresAt:time}),b=add(s,201,1,{boundTo:'other'}),c=add(s,201,1,{boundTo:'hero'}),d=add(s,101,2,{expiresAt:time}),e=add(s,102,3,{boundTo:'hero'}),f=add(s,101,5)
  const denied=[()=>equip(s,a,time),()=>equip(s,b),()=>useBatch(s,[line(d)],time),()=>sellBatch(s,[line(c)]),()=>split(s,c,1),()=>merge(s,a,b)].map(fn=>reject(s,fn))
  equip(s,a,time-1);remove(s);equip(s,c);eq(s.weapon.uid,c)
  useBatch(s,[line(d,2),line(e,2)],time-1);eq(count(s,102),1);eq(count(s,101),5)
  sellBatch(s,[line(a),line(f,3)]);eq(s.gold,120);eq(count(s,101),2);eq(count(s,201),1);round(s);return {denied,s}
 })
 check('2e eligible legacy selection, physical count vs documented task',()=>{
  const s=empty();grant(s,101,3,{boundTo:'other'});grant(s,101,1,{expiresAt:1});grant(s,101,1)
  use(s);eq(count(s,101),4);reject(s,()=>use(s));eq(ready(s),id==='Codex')
  const task=ready(s);sell(s,101);eq(count(s,101),3);reject(s,()=>sell(s,101))
  return {ownedBeforeSale:4,usable:0,readyBeforeSale:task}
 })
 check('3a corrupt v2 and overflow rejected',()=>{
  const s=load(raw)
  for(const edit of [v=>v.version=3,v=>v.weapon.uid=v.items[0].uid,v=>delete v.weapon.affixes,v=>v.items[0].qty=11,v=>v.nextUid=2]){
   const v=structuredClone(s);edit(v);assert.throws(()=>load(JSON.stringify(v)))
  }
  s.gold=Number.MAX_SAFE_INTEGER;return reject(s,()=>sell(s,201))
 })
 const damaged=load(raw);damaged.weapon.boundTo='other'
 let foreign
 try{foreign=load(JSON.stringify(damaged)).weapon}catch(e){foreign={rejected:e.message}}
 const out={id,results,optionalProbe:{input:'v2 worn weapon.boundTo=other, characterId=hero',foreign}}
 fs.writeFileSync('proof1/'+id+'-ledger.json',JSON.stringify(out,null,2))
 console.log(id,results.map(x=>x.pass),results.filter(x=>!x.pass),foreign)
}
