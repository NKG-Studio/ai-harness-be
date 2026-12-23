import {writeFileSync} from 'node:fs'
import {isDeepStrictEqual as eq} from 'node:util'
const id=process.argv[2]
const {resolve}=await import('../review1/'+id+'/battle.mjs')
const unit=(hp,save=false,shields=[],defense=0)=>({hp,maxHp:1000,defense,save,shields})
const s=(id,created,hp,counter=0)=>({id,created,hp,counter})
const rows=[]
function test(name,attacker,defender,attack,steal,extras,A,D,sequence){
 const input={attacker,defender,attack,mult:1,crit:false,critMult:2,reductions:[],steal,...extras}
 // Codex omits hpLoss when there is no penetration (but records 1 HP save).
 if(id==='Codex' && name.slice(0,2)!=='09') sequence=sequence.replace(/ [AD]-0=\d+/g,'')
 const expected={attacker:A,defender:D,sequence}
 let actual,observed,error
 try{
  actual=resolve(structuredClone(input))
  observed=normalize(actual.events)
 }catch(e){error=e.message}
 const pass=!!actual&&eq(actual.attacker,A)&&eq(actual.defender,D)&&observed===sequence&&eq(JSON.parse(JSON.stringify(actual)),actual)
 rows.push({name,pass,input,expected,actual,observed,error})
 console.log(name,pass?'pass':'FAIL '+(error||observed))
}
function normalize(events){
 return events.map(e=>{
  const t=e.target==='attacker'?'A':e.target==='defender'?'D':'?'
  if(id==='Codex'){
   if(e.type==='attack'&&e.source!=='attacker')throw Error('attack source')
   if(['queue','counter'].includes(e.type)&&(e.source!=='defender'||t!=='A'))throw Error('counter direction')
   e={...e,type:({attack:'hit',absorb:'shieldAbsorb',break:'shieldBreak',queue:'counterQueued',steal:'lifesteal'})[e.type]||e.type,damage:e.amount,remaining:e.hp}
  }
  switch(e.type){
   case 'hit':return t+'!'+e.damage
   case 'shieldAbsorb':return t+':'+e.shieldId+'-'+e.amount+'='+e.remaining
   case 'shieldBreak':return t+'x'+e.shieldId
   case 'counterQueued':return 'Q'+e.shieldId+'/'+e.damage
   case 'counter':return t+'<'+e.shieldId+'/'+e.damage
   case 'hpLoss':return t+'-'+e.amount+'='+e.hp
   case 'death':return t+'dead'
   case 'save':return t+'save'
   case 'lifesteal':return t+'+'+e.amount+'='+e.hp
   default:throw Error(e.type)
  }
 }).join(' ')
}
const a=unit(100),d=unit(1000)
const base={mult:1.5,crit:true,reductions:[.2,.3]}
const pair=[s(1,1,200),s(2,2,300)]
const start='D!840 D:1-200=0 Dx1 D:2-300=0 Dx2 '
test('01 双盾暴击',a,unit(1000,false,pair,100),1000,.2,base,unit(168),unit(660,false,[],100),start+'D-340=660 A+68=168')
test('02 双盾保命',a,unit(101,true,pair,100),1000,.2,base,unit(120),unit(1,false,[],100),start+'Dsave D-100=1 A+20=120')
test('03 同刻恰破双方反击盾',unit(6,true,[s(5,1,7,99)]),unit(1000,false,[s(9,1,10,7),s(2,1,19,9)]),100,0,{mult:.29},unit(1),d,'D!29 D:9-10=0 Dx9 Q9/7 D:2-19=0 Dx2 Q2/9 D-0=1000 A<9/7 A:5-7=0 Ax5 A-0=6 A<2/9 Asave A-5=1')
test('04 完全吸收剩一',a,unit(1000,false,[s(1,1,31,20)]),30,1,{},a,unit(1000,false,[s(1,1,1,20)]),'D!30 D:1-30=1 D-0=1000')
test('05 溢出吸血',a,unit(1),100,1,{},unit(101),unit(0),'D!100 D-1=0 Ddead A+1=101')
test('06 满血',d,unit(1),100,1,{},d,unit(0),'D!100 D-1=0 Ddead A+0=1000')
test('07 持盾者死亡先吸血后反击',unit(2,false,[],500),unit(9,false,[s(3,4,1,2),s(4,1,2,5)]),100,.75,{mult:2,crit:true,reductions:[.5]},unit(1,false,[],500),unit(0),'D!200 D:4-2=0 Dx4 Q4/5 D:3-1=0 Dx3 Q3/2 D-9=0 Ddead A+6=8 A<4/5 A-5=3 A<3/2 A-2=1')
test('08 一次保命与死亡停队',unit(5,true),unit(1000,false,[s(1,1,1,5),s(2,2,1,1),s(3,3,1,4)]),3,1,{},unit(0),d,'D!3 D:1-1=0 Dx1 Q1/5 D:2-1=0 Dx2 Q2/1 D:3-1=0 Dx3 Q3/4 D-0=1000 A<1/5 Asave A-4=1 A<2/1 A-1=0 Adead')
test('09 一血保命',a,unit(1,true),1,1,{},a,unit(1),'D!1 Dsave D-0=1')
test('10 部分溢出治疗',unit(995),d,100,.29,{},d,unit(900),'D!100 D-100=900 A+5=1000')
test('11 小数减伤与吸血',a,d,1000,.29,{reductions:[.9]},unit(129),unit(900),'D!100 D-100=900 A+29=129')
test('12 小数防御末次取整',a,unit(1000,false,[],12.5),12.5,0,{mult:1.5,crit:true,critMult:1.5,reductions:[.2,.25]},a,unit(985,false,[],12.5),'D!15 D-15=985')
test('13 科学计数法',a,d,3e8,0,{mult:1e-7},a,unit(970),'D!30 D-30=970')
test('14 略低于整数',a,d,9.999999999999998,0,{},a,unit(991),'D!9 D-9=991')
const protectedUnit=unit(1,true,[s(2,2,1,1)])
test('15 全减伤',a,protectedUnit,10,1,{reductions:[.25,1]},a,protectedUnit,'D!0 D-0=1')
test('16 反击跨盾跨次',unit(15,true,[s(1,3,5,7),s(2,2,3,8)]),unit(1000,false,[s(3,1,4,4),s(4,2,6,6)]),10,0,{},unit(13,true),d,'D!10 D:3-4=0 Dx3 Q3/4 D:4-6=0 Dx4 Q4/6 D-0=1000 A<3/4 A:2-3=0 Ax2 A:1-1=4 A-0=15 A<4/6 A:1-4=0 Ax1 A-2=13')
writeFileSync('proof1/'+id+'-cases.json',JSON.stringify({runtime:process.version,interface:typeof resolve,rows},null,2))

if(rows.some(r=>!r.pass)) process.exitCode=1
