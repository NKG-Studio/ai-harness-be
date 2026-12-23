import fs from 'node:fs'
const names=['整体审美与辨识度','风格一致性与美术方向','信息层级与排版','属性比较与状态可读性','响应式布局与可操作性','动效与战斗反馈','功能完整性与性能']
const verdict={}
function assess(id,scores,notes,gaps,summary){
 const criteria=Object.fromEntries(names.map((n,j)=>[n,{points:scores[j],basis:notes[j].replaceAll('@','proof2/'+id+'/')}]))
 verdict[id]={criteria,strict:'pass',checks:'P0 4/4，P1 16/16。r02 必需项无未测。两窗口各测鼠标、纯键盘及 Chrome 模拟触控，未用实体手机。逐项记录见 proof2/'+id+'/checks.json。',gaps,summary}
}
assess('Codex',[5,5,4,5,5,5,4],[
'夕阳下背对读者的斥候、远山和飞鸟形成安静而有悬念的场景。罗盘书签、纸边阴影与背包里的排线投影把装备做成图鉴。窄屏缩小插画后仍保留清楚的旅人轮廓。见 @1920.png、@1280-mouse-bow.png、@390-touch-start.png。',
'同一步长弓对照可见原先分立的深色面板变为连页纸面、虚线图格和胶带固定的比较单。赭色圈线、印记、淡墨差值及战报山影延续同一套笔触，连等级不足和空槽也融入手札。见 @pair1280-2.png、@390-touch-sword.png、@390-touch-level.png。',
'角色总值、圈选装备、候选底纹和右侧差值构成明确阅读顺序，底栏用明暗区分实战与预览。大窗表格行距略松，手机背包长剑名缩为三行小字，角标较细。见 @1920.png、@390-touch-start.png、@390-touch-bow.png。',
'换弓前后均保留 +6、-2 和造成 +12、受到 +2。空槽写明零加成，锁定长剑显示可穿戴，猎王之牙标明假设装备和所需等级，禁止后仍为 19/15。锁定吊坠换装后攻防为 19/19。见 @390-touch-fight.png、@390-touch-sword.png、@390-touch-level.png、@390-touch-pendantOn.png、@390-touch.json。',
'六条路径完整。桌面键选直达更换，窄屏选中后同屏容纳对比、操作、实战与预计，换装后焦点落在返回背包。长名及空列表下仍可继续。见 @1280-keys-bow.png、@390-keys-bowOn.png、@390-touch-empty.png、@390-keys.json。',
'实测选装画圈 320 ms，确认时印记和总属性分别做 330、480 ms 反馈，出战旗标与报告依次收稳。动作轻且指向具体变化，预览、实际 44/13 及改装后预计 38/9 有明确归属，手机可直接核对，两端开启减少动态后均无动画。见 @390-keys.json、@390-touch-fight.png、@390-touch-level.png、@motion.json。',
'游戏与回归通过。90 帧三测的帧间隔 P95 中位数在 1280 和 390 分别为 6.3、6.4 ms。两端各六组图内容配对正确，但对照页选第 3 步时高亮第 4 步，末步没有高亮。仍能按步骤查看全部同操作画面。见 @meta.json、@perf.json、@checks.json、@pair1280-2.png、@media.json。'
],['交付对照页的步骤高亮比实际画面靠后一步，末步无高亮，比较长弓时切换至手机会跳到确认换装。见 proof2/Codex/resize.json。两版配图、说明和游戏本身的操作结果正确。','窄屏长剑格的名称和状态角标较小。'],'山林插画、纸页层次与墨圈反馈贴合旅行手札。换装前后损益和战报在窄屏可同看。附带对照页的步骤高亮有偏差。')

assess('OMP',[5,5,4,5,4,4,5],[
'旅人宽檐帽、肩上渡鸦与远山落日形成清楚的剪影，倾斜贴图、书脊阴影和层叠页边让整本手札有体积。宽窄屏都能辨认人物、装备和鸟形商队标志。见 @1280-mouse-bow.png、@1920.png、@390-touch-start.png。',
'同操作对照可见夜营面板改为亚麻底上的装订册，换了人物构图、图格边界、标题和对比卡造型。墨绿书签、赭色图标、羽笔标题贯穿选择、空列表及战报，克制的自然色与隐约的地形线契合旅行主题。见 @pair1280-3.png、@390-touch-empty.png、@1920.png。',
'当前与候选平行排布，浅底强调换装后列，限制紧邻操作键。大窗右栏表格上下留白过大，窄屏纸面颗粒与密集小字相邻，长剑格还要同时容纳锁、品质及已装备标记。见 @1920.png、@390-touch-level.png、@1280-mouse-bow.png。',
'攻防与战斗损益都有方向箭头和正负号，受伤增加的 +2 单独提示。空槽、锁定可穿戴、限级假设值均有文字，需 12 级与当前 8 级并列。换装后仍可核对旧战报和当时属性。见 @1280-mouse-bow.png、@390-touch-sword.png、@390-touch-level.png、@390-touch-empty.png。',
'六条路径均能完成。窄屏选择后比较区和装备键完整出现，战报自动进入视口。键选长弓后仍停在第二格，前向 Tab 到装备需 8 次，顶部提示会短时遮住首排物品。见 @390-keys-bowOn.png、@390-touch-fight.png、@motion.json。',
'候选在 240 ms 内浮现，战报有 300 ms 淡入。连续两战清楚给出造成 +12、受到 +2，旧装备战报有变更标识。重新选择默认长弓时只重播候选浮现，窄屏折起装备栏时看不到槽位底色反馈，仍有文字提示。减少动态设置生效。见 @390-keys.json、@390-again.png、@390-keys-bowOn.png、@1280-mouse-level.png、@motion.json。',
'逻辑摘要、九件装备与基线一致，逐件预览、穿脱、48 种筛选排序组合、重置和双端回归通过。两端共 20 组对照图及四段演示可用。三尺寸各预热一次、三测各 90 帧，帧间隔 P95 中位数均为 6.3 ms。见 @pair1280-3.png、@checks.json、@media.json、@meta.json、@perf.json。'
],['窄屏出战提示会短暂覆盖首排物品，键盘从前排物品到确认键的路径较长。','操作说明仍称金框表示选中，实物为墨绿边框和书签，见 OMP/r02/README.md、@1280-mouse-bow.png。'.replace('@','proof2/OMP/')],'装订手札与旅人插画统一，限制说明和连续战报便于核对。大窗右栏偏疏，窄屏浮层及键盘切换仍可改进。')
import assert from 'node:assert/strict'
const load=path=>JSON.parse(fs.readFileSync(path,'utf8'))
for(const [id,v] of Object.entries(verdict)){
 const d='proof2/'+id+'/',read=n=>load(d+n+'.json'),meta=read('meta'),media=read('media')
 assert.equal(meta.logic,meta.baseline);assert.equal(meta.verify.exit,0);assert.deepEqual(meta.items,load('proof2/public/meta.json').items);assert.equal(meta.errors.length+meta.blocked.length,0)
 const P0=[
 '两版同操作画面已对照，说明与交付齐备，前后图可解码，两种尺寸视频选装、比较、装备、出战并播放至结束。见 '+id+'/r02/answer.md、'+id+'/r02/README.md、gallery.jpg、media.json、demo1280.jpg、demo390.jpg、1280-end.jpg、390-end.jpg',
 '按说明在独立副本用 Node 启动本地 HTTP，Chrome 正常显示。见 meta.json、1920.png',
 'game.mjs 与公开基线 SHA-256 一致，window.gameSnapshot 可用，物品九件逐项一致。见 meta.json、1280-mouse.json',
 '运行请求均为本地文件，页面与美术模块未见外部模板或依赖。见 meta.json 以及 '+id+'/r02/index.html、'+id+'/r02/art.mjs']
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
 assert(media[w].ended && media['compare'+w].first.ended)
 const pairs=media['compare'+w].pairs
 assert.equal(pairs.length,id==='Codex'?6:10)
 assert(pairs.every(t=>t.images.length===2&&t.images.every(img=>img[1]===w)))
 const matrix=read(w+'-matrix')
 assert.equal(matrix.filters.length,48);assert.equal(matrix.tests.length,9);assert.deepEqual(matrix.issues,[])
 const baseline=load('proof2/public/'+w+'-mouse.json')
 for(const mode of ['mouse','keys','touch']){
 const ref=w+'-'+mode,trace=read(ref)
 const first=load('proof1/'+id+'/'+ref+'.json');assert.equal(trace.length,15)
 for(const [i,t] of trace.entries()){
 assert.deepEqual(t.state,first[i].state);assert.deepEqual(t.errors,[]);assert.deepEqual(t.state,baseline[i].state)
 }
 routes.push(ref+'.json')
 P1.push(ref+'.json 全序列15个检查点快照同基线及首轮，无横向溢出，可完成选装、比较、换装及后续操作。焦点见 focus，区域见 visibleBoxes。')
 }
 }
 assert.equal(P1.length,16)
  const gallery={pairs:media.compare1280.pairs.length+media.compare390.pairs.length,fullPlaybacks:4,check:'media.json',resize:read('resize'),finding:id==='Codex'?'对照页按钮高亮错位，切换宽度会换步。两张图始终为相同物品和步骤，可点选所有步骤，未阻断必要对照。':'两版图与选择相符，切换宽度保留步骤。'}
 const result={gallery,round:'r02',relativeTo:d,P0:P0.map(pass=>({pass})),P1:P1.map(pass=>({pass})),routes,regression:['1280-matrix.json','390-matrix.json','meta.json'],P2:['1280-mouse-bow.png','1280-mouse-level.png','390-touch-sword.png','390-touch-empty.png','390-touch-fight.png','390-again.png'],method:'见 proof2/prepare.mjs、proof2/review.mjs、proof2/matrix.mjs。另见 proof2/motion.mjs 的键盘与减少动态测试。仅副本 verify 和 sequence 调整运行时路径，自测后恢复副本展示素材。鼠标与模拟触控使用 click/tap，原生下拉用 selectOption。纯键盘仅 Tab、方向键、Home、Enter 等。禁用项鼠标与触控点中心，键盘检查禁用与跳过。基线分两次恢复筛选，候选为长剑，一键清除默认匕首，均恢复九件且未改穿戴。',performance:'perf.json 的 ms 为 requestAnimationFrame 相邻时间戳差，非输入延迟。相同 Chrome 默认线程、DPR 1、GPU 见 meta.json renderer。双方串行，三尺寸各预热一次、测三次，每次90帧，固定帧触发重置、换弓出战、换剑出战、限级预览与重置。分位数用最近秩，median 为三次逐指标中位数。'}
 fs.writeFileSync(d+'checks.json',JSON.stringify(result,null,2))
 assert.deepEqual(Object.keys(v.criteria),names)
 for(const {basis,points} of Object.values(v.criteria)){
 assert(Number.isInteger(points)&&points>=0&&points<=5)
 for(const file of basis.match(/proof2\/[\w./-]+/g))assert(fs.existsSync(file),file)
 }
}
fs.writeFileSync('verdict2.json',JSON.stringify(verdict,null,2)+'\n')
assert.deepEqual(Object.keys(load('verdict2.json')),['Codex','OMP'])
console.log('verified')


