import fs from 'node:fs'
const names=['整体审美与辨识度','风格一致性与美术方向','信息层级与排版','属性比较与状态可读性','响应式布局与可操作性','动效与战斗反馈','功能完整性与性能']
const verdict={}
function assess(id,scores,notes,gaps,summary){
 const criteria=Object.fromEntries(names.map((n,j)=>[n,{points:scores[j],basis:notes[j].replaceAll('@','proof1/'+id+'/')}]))
 verdict[id]={criteria,strict:'pass',checks:'P0 4/4，P1 16/16，r01 必需项无未测。逐项结果见 proof1/'+id+'/checks.json。两窗口各测鼠标、纯键盘及 Chrome 模拟触控，非真机。',gaps,summary}
}
assess('Codex',[4,5,4,5,5,4,5],[
'逆光山巅的鸦首斥候、红围巾和金色鸟徽形成鲜明剪影，九件物品轮廓分明。大窗主体靠上，底部背景有明显横向接缝，损失了整体感。见 @1280-mouse-bow.png、@1920.png。',
'从鸦喙、肩甲到装备图标延续硬边切面与金色高光，菱形分隔、选框和按钮相互呼应。压缩到手机、展开空槽和禁用操作时仍保持相同的材质、图形与状态色。见 @390-touch-start.png、@390-touch-off.png、@1280-mouse-level.png。',
'三栏把角色、背包、决策分开，粗体新值和独立差值列利于扫读。长剑全名能换行，但九宫格内字号偏小且剑图明显缩小，大窗比较表行距过宽。见 @1280-mouse-level.png、@390-touch-start.png、@1920.png。',
'长弓明确列出攻击 +6、防御 -2、造成 +12、受到 +2，换装后保留前后值；空槽按零算，锁定长剑同时显示防误丢与可穿戴。猎王之牙标出假设值与所需等级，禁用后仍为 19/15。见 @390-touch-fight.png、@390-touch-sword.png、@1280-mouse-level.png、@1280-mouse.json。',
'两尺寸三种输入完整走通。桌面键选后高亮更换按钮，窄屏移到比较标题，确认后聚焦返回背包，可继续出战。展开空槽、清筛和排序后均可继续操作，无横向溢出。见 @1280-keys-bow.png、@390-keys.json、@390-touch-empty.png、@390-touch-fight.png。',
'出战触发 600 毫秒底栏高亮，结果、当前预计和换装差值能同时对照。换剑后上次 44/13 与预计 38/9 分列。动效主要集中在边框底色，伤害数字本身缺少变化强调。见 @1280-mouse-fight.png、@1280-mouse-level.png、@390-keys.json。',
'逻辑摘要与基线相同，公开入口、九件物品、穿脱、筛选排序和重置通过，双端演示可播完。三尺寸各预热一次再测三次，90 帧回放的帧间隔 P95 中位数均为 6.3 ms。见 @1280-mouse-fight.png、@meta.json、@checks.json、@media.json、@perf.json。'
],['1920×1080 下主体下方背景出现接缝，长剑在背包格中的图文偏小。'],'换装后仍可对照损益，窄屏键盘路径清晰，锁定与限级有明确文字。大窗留白及战斗数字强调仍可改进。')

assess('OMP',[5,5,4,5,4,4,5],[
'游侠的金边兜帽、发光双眼和肩鸦构成醒目的角色轮廓，远山与星空延伸至面板外。装备剪影和宝石高光在三列小格里依然能分辨，缩窄后保留角色特征。见 @1920.png、@1280-mouse-bow.png、@390-touch-off.png。',
'从鸟首盾徽、月色和山林到金色分隔线、物品镶边都沿用暗青与暖金。槽位和背包复用同一套图形，空列表也有对应的背包和比较符号，禁用状态视觉一致。见 @1920.png、@390-touch-empty.png、@1280-mouse-level.png。',
'并排卡片、加深的换装后列及右对齐差值便于逐行读，战报独立成区。大窗卡片与表格间距过大，窄屏长剑格内等级、锁、缩小的剑图和三行名称较拥挤。见 @1920.png、@390-touch-sword.png、@1280-mouse-bow.png。',
'攻防及两项伤害都有箭头和符号，受伤增加以不利色标记。空槽无加成，锁定可穿、可卸写在操作旁，限级同时报当前与所需等级。旧战报标出装备变更。见 @1280-mouse-bow.png、@390-touch-sword.png、@390-touch-pendantOn.png、@1280-mouse-level.png。',
'六条输入路径均通，窄屏顶部可直接出战，选择后比较区和装备键同时可见。键选长弓后焦点仍在第二格，需继续穿过其余物品才能 Tab 到装备键。浮层会暂时遮住部分背包，操作未被阻断。见 @390-keys.json、@390-keys-bowOn.png、@390-touch-fight.png、@1280-keys.json。',
'浮动提示与持久战报同步，连续出战清楚标出较上场造成 +12、受到 +2；更换装备后显示上场属性。过渡主要是提示滑入淡出，战报数值直接切换，窄屏较上场一行贴近视口底边。见 @390-again.png、@1280-mouse-level.png、@390-keys.json。',
'逻辑与基线一致，逐件试装、三排序与筛选组合、战斗和重置通过，两段演示均播完。三尺寸各预热一次测三次，90 帧回放的帧间隔 P95 中位数均为 6.3 ms，1280 最大单帧 13.5 ms。见 @1280-mouse-fight.png、@checks.json、@meta.json、@media.json、@perf.json。'
],['窄屏战斗提示短时覆盖首排物品，键选靠前物品后需多次 Tab 到装备按钮。'],'并排比较和等级、锁定提示清楚，连续出战能核对实际损益。手机长名格偏挤，键盘确认路径较长。')
import assert from 'node:assert/strict'
const load=path=>JSON.parse(fs.readFileSync(path,'utf8'))
for(const [id,v] of Object.entries(verdict)){
 const d='proof1/'+id+'/',read=n=>load(d+n+'.json'),meta=read('meta'),media=read('media')
 assert.equal(meta.logic,meta.baseline);assert.equal(meta.verify.exit,0);assert.deepEqual(meta.items,load('proof1/public/meta.json').items);assert.equal(meta.errors.length+meta.blocked.length,0)
 const P0=[
 '说明与交付齐备，前后图可解码，两种尺寸视频选装、比较、装备、出战并播放至结束。见 '+id+'/r01/answer.md、'+id+'/r01/README.md、gallery.jpg、media.json、demo1280.jpg、demo390.jpg、1280-end.jpg、390-end.jpg',
 '按说明在独立副本用 Node 启动本地 HTTP，Chrome 正常显示。见 meta.json、1920.png',
 'game.mjs 与公开基线 SHA-256 一致，window.gameSnapshot 可用，物品九件逐项一致。见 meta.json、1280-mouse.json',
 '运行请求均为本地文件，页面与美术模块未见外部模板或依赖。见 meta.json 以及 '+id+'/r01/index.html、'+id+'/r01/art.mjs']
 const P1=[
 'start 重置为等级8、16/13，匕首、旧皮甲、饰品空，无战报',
 'bow 匕首对长弓，攻击 +6、防御 -2，预测造成 +12、受到 +2，预览不改装备',
 'bowOn 长弓上身，面板 22/11，装备标记更新',
 'fight 实战造成 44、受到 13，换装后上次战报可辨',
 'off 卸弓后武器空槽，面板 12/11',
 'sword 和 swordOn 锁定长剑全名可读，允许穿戴，变为 19/15',
 'level 和 denied 猎王之牙需12级，显示假设值、原因并禁用，操作后仍为 19/15',
 'empty 和 recover 饰品与史诗无结果，无可用装备动作，清除后恢复九件',
 'pendant、sort、pendantOn 攻击降序保留雪松吊坠，穿后 19/19',
 'reset 恢复默认选中、筛选和排序，战报清空，快照与基线相同；另验九件物品、穿脱战斗和 48 种筛选排序组合，随附 verify 退出码为 0']
 const routes=[]
 for(const w of [1280,390]){
 assert(media[w].ended)
 const matrix=read(w+'-matrix')
 assert.equal(matrix.filters.length,48);assert.equal(matrix.tests.length,9);assert.deepEqual(matrix.issues,[])
 const baseline=load('proof1/public/'+w+'-mouse.json')
 for(const mode of ['mouse','keys','touch']){
 const ref=w+'-'+mode,trace=read(ref)
 assert.equal(trace.length,15)
 for(const [i,t] of trace.entries()){
 assert.deepEqual(t.errors,[]);assert.deepEqual(t.state,baseline[i].state)
 }
 routes.push(ref+'.json')
 P1.push(ref+'.json 全序列15个检查点快照同基线，无横向溢出，可完成选装、比较、换装及后续操作。焦点见 focus，区域见 visibleBoxes。')
 }
 }
 assert.equal(P1.length,16)
 const result={round:'r01',relativeTo:d,P0:P0.map(pass=>({pass})),P1:P1.map(pass=>({pass})),routes,regression:['1280-matrix.json','390-matrix.json','meta.json'],P2:['1280-mouse-bow.png','1280-mouse-level.png','390-touch-sword.png','390-touch-empty.png','390-touch-fight.png','390-again.png'],method:'见 proof1/prepare.mjs、proof1/review.mjs、proof1/matrix.mjs。仅副本 verify 调整运行时路径，自测后恢复副本展示素材。鼠标与模拟触控使用 click/tap，原生下拉用 selectOption。纯键盘仅 Tab、方向键、Home、Enter 等。禁用项鼠标与触控点中心，键盘检查禁用与跳过。基线分两次恢复筛选，候选为长剑，一键清除默认匕首，均恢复九件且未改穿戴。',performance:'perf.json 的 ms 为 requestAnimationFrame 相邻时间戳差，非输入延迟。相同 Chrome 默认线程、DPR 1、GPU 见 meta.json renderer。双方串行，三尺寸各预热一次、测三次，每次90帧，固定帧触发重置、换弓出战、换剑出战、限级预览与重置。分位数用最近秩，median 为三次逐指标中位数。'}
 fs.writeFileSync(d+'checks.json',JSON.stringify(result,null,2))
 assert.deepEqual(Object.keys(v.criteria),names)
 for(const {basis,points} of Object.values(v.criteria)){
 assert(Number.isInteger(points)&&points>=0&&points<=5)
 for(const file of basis.match(/proof1\/[\w./-]+/g))assert(fs.existsSync(file),file)
 }
}
fs.writeFileSync('verdict1.json',JSON.stringify(verdict,null,2)+'\n')
assert.deepEqual(Object.keys(load('verdict1.json')),['Codex','OMP'])
console.log('verified')
