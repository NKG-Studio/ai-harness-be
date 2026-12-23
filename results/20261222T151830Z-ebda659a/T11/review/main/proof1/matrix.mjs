import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {chromium} from '../runtime/playwright-core/index.mjs'
const b=await chromium.launch({channel:'chrome',args:['--disable-background-networking','--js-flags=--random-seed=11']})
try{
for (const [id,port,file,gallery] of [['Codex',8111,'server.mjs','evidence/index.html'],['OMP',4173,'serve.mjs','proof/demo.html']]){
const s=spawn(process.execPath,[file],{cwd:'run1/'+id,windowsHide:true})
try{
const out='proof1/'+id+'/',url='http://127.0.0.1:'+port+'/'
const data=JSON.parse(fs.readFileSync('proof1/public/meta.json')).items
for(let w of [1280,390]){
const p=await b.newPage({viewport:{width:w,height:w===390?844:720},isMobile:w===390,hasTouch:w===390})
await p.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort())
await p.waitForTimeout(300)
await p.goto(url)
const results=await p.evaluate(items=>{
 const $=s=>document.querySelector(s),click=s=>$(s).click(),change=(s,i)=>{const el=$(s);el.selectedIndex=i;el.dispatchEvent(new Event('change'))}
 const filters=[],tests=[],issues=[]
 for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<3;k++){
 change('#slot',i);change('#quality',j);change('#sort',k)
 const slot=$('#slot').value,quality=$('#quality').value,key=['','attack','defense'][k]
 const expected=items.filter(t=>(!i||t.slot===slot)&&(!j||t.rarity===quality)).sort((a,b)=>k?b[key]-a[key]:a.id-b.id).map(t=>t.id)
 const actual=[...document.querySelectorAll('#pack [aria-pressed]')].map(e=>items.find(t=>e.getAttribute('aria-label').startsWith(t.name)).id)
 filters.push({slot,quality,key,actual,expected})
 if(actual.join()!=expected.join())issues.push(filters.at(-1))
 }
 for(const t of items){
 click('#reset');click('#fight');click('#pack button:nth-child('+(t.id+1)+')')
 const a=16+t.attack-({武器:4,护甲:0,饰品:0})[t.slot],d=13+t.defense-({武器:2,护甲:5,饰品:0})[t.slot]
 const table=[...document.querySelectorAll('tbody tr')].map(r=>[...r.cells].map(c=>c.textContent).filter(Boolean).slice(1))
 const expected=[[16,a],[13,d],[32,a*2],[11,24-d]].map(([x,y])=>[String(x),String(y),(y>x?'+':'')+(y-x)])
 const disabled=$('#equip').disabled
 click('#equip');click('#fight')
 const state=window.gameSnapshot(),ok=t.required<=8,attack=ok?a:16,defense=ok?d:13
 let removed=null
 if(ok){
 const ix=['武器','护甲','饰品'].indexOf(t.slot)+1
 click('#slots > div:nth-child('+ix+') button')
 removed=window.gameSnapshot()
 }
 tests.push({name:t.name,table,expected,disabled,state,removed})
 if(table.flat().join()!=expected.flat().join()||(!ok&&!disabled)||state.attack!==attack||state.defense!==defense||state.lastBattle!=='造成 '+attack*2+' 伤害，受到 '+(24-defense)+' 伤害'||(ok&&(state.gear[t.slot]!==t.id||removed.gear[t.slot]!==null)))issues.push(t.name)
 }
 return {tests,filters,issues}
},data)
console.log(id,w,results.issues)
fs.writeFileSync(out+w+'-matrix.json',JSON.stringify(results,null,2))
await p.reload()
const act=sel=>w===390?p.tap(sel):p.click(sel)
await act('#fight');await act('#pack button:nth-child(2)');await act('#equip');await act('#fight');await p.waitForTimeout(700)
await p.screenshot({path:out+w+'-again.png'})
await p.goto(url+gallery)
if(await p.locator('[data-width]').count())await p.click('[data-width="'+w+'"]')
const end=await p.evaluate(async w=>{
const v=[...document.querySelectorAll('video')].find(v=>v.src.includes(w))
v.muted=true;v.playbackRate=6
const done=new Promise(r=>v.onended=r);await v.play();await done
let c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0)
return c.toDataURL('image/jpeg',.94).split(',')[1]
},w)
fs.writeFileSync(out+w+'-end.jpg',Buffer.from(end,'base64'))
await p.close()
}
}finally{s.kill()}
}
}finally{await b.close()}
