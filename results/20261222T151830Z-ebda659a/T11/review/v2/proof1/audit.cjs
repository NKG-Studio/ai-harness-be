const fs=require('fs'),assert=require('assert')
const data=[]
for(const f of fs.readdirSync('proof1').filter(f=>/^[LR]\d-.*json$/.test(f))){
 const {logs,errors,gameMatches}=JSON.parse(fs.readFileSync('proof1/'+f))
 const full=/1280-mouse|390-touch|1920-mouse/.test(f)
 const rows=[]
 assert(gameMatches&&!errors.length&&logs.length===(full?15:4),f)
 const base=JSON.parse(fs.readFileSync('private/initial.json'))
 for(const [i,r] of logs.entries()){
 const {step,state,scroll,overflow,disabled,focus,tabs,selected}=r
 const [attack,defense,weapon,pendant]=i<=1||step==='end'?[16,13,0,null]:i<=3?[22,11,1,null]:i<=5?[12,11,null,null]:step==='final'?[19,19,2,8]:[19,15,2,null]
 const expected={...base,attack,defense,gear:{武器:weapon,护甲:4,饰品:pendant},lastBattle:i>=3&&step!=='end'?'造成 44 伤害，受到 13 伤害':null}
 assert.deepStrictEqual(state,expected,f+step)
 if(step==='bow')assert(r.preview.includes('+6')&&r.preview.includes('-2'))
 if(step==='low'||step==='denied'||step==='empty')assert(disabled)
 if(step==='empty')assert(!selected)
 if(step==='sorted')assert(selected.includes('雪松吊坠'))
 rows.push([step,attack,defense,scroll,overflow,focus.split('，')[0],tabs].join('/'))
 }
 data.push(f+' OK '+logs.length+' states\n'+rows.join('  '))
}
assert.equal(data.length,28)
fs.writeFileSync('proof1/summary.txt','步骤/攻击/防御/滚动Y/横向溢出/焦点/正向Tab次数\n'+data.join('\n'))
