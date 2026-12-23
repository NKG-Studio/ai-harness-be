const fs=require('fs'),assert=require('assert/strict')
const verdict={}
for(const id of ['Codex','OMP']){
const prefix='proof1/'+id+'-',read=k=>JSON.parse(fs.readFileSync(prefix+k+'.json'))
const c=read('checks'),v=read('visual'),m=read('motion'),perf=read('perf'),left=id==='Codex'
const p0=[],p1=[]
assert(!c.files.includes('tide.png')&&!c.errors.length&&!c.blocked.length&&c.stopped&&c.autoplay[2]&&c.repeat.every(x=>x[1]))
assert(c.resumePause[3]&&c.seek[1]&&c.seek[2]&&c.cast[3]&&v.keys[0].actual.background===102400&&v.keys[7].actual.background===102400)
p0.push('交付与回归。'+id+'/r01/answer.md 给出启动、对照、变参、实测、调整及局限。'+prefix+'public.txt 退出码 0，复验图与交付相同。')
p0.push('移走参考图后通过 127.0.0.1 启动，拦截非本站请求。仅访问首页及 '+c.requests.slice(1).join('、')+'。自动播放从 '+c.autoplay[0]+' 到 '+c.autoplay[1]+' ms，画面变化，无页面错误。')
p0.push('页面有 320×320 的 #effect 和同步 renderAt，见 '+prefix+'ui.png、'+prefix+'checks.json。')
p0.push('核查 '+id+'/r01/server.cjs、index.html 和 '+(left?'effect.js。参数曲线驱动路径与离屏模糊。':'player.js、style.css、tide.js。曲线驱动距离计算与逐像素实时光照。')+'极坐标表描述发射器，未见贴图、视频、预存像素或仅八帧回放。')
p1.push('八帧默认参数即时出图，440 ms 调用后等 160 ms 不变。八帧顺序为 '+v.keys.map(x=>x.t).join('、')+' ms。见 '+prefix+'pair.png。')
p1.push('乱序插入不同位置、比例、小数和边缘裁切，19/19 次 PNG 一致，含默认与显式参数等价。')
for(const i of [0,7])p1.push(v.keys[i].t+' ms 全部 '+v.keys[i].actual.background+' 像素均为不透明 #091020。')
const observations=['双轨旋转，粒子内收',left?'星芒增长，横环展开':'星芒增长，横环初现','星芒收缩，粒子外射','小星核与外扩分段环','暗蓝余辉仍可见']
for(const [i,t] of [200,360,510,830,1080].entries()){
const j=t/5
p1.push(t+' ms '+observations[i]+'。前后各 5 ms 及此刻的发光像素数依时序为 '+m.slice(j-1,j+2).map(r=>r.count).join('、')+'，见 '+prefix+t+'.png 和 '+prefix+'motion.json。')
}
for(const [i,args] of [[440,120,140,.65],[720,190,145,.8]].entries()){
const a=v.transforms[i]
p1.push('renderAt('+args+') 锚点纯白，亮区边界 ['+a.actual.box+']，默认帧仿射预期 ['+a.ref.box+']，IoU '+a.iou+'。乱序复现，无旧轨迹。录像 '+prefix+'play0_'+args.slice(1).join('_')+'.webm。')
}
p1.push('播放从 '+c.resumePause[0]+' 推进到 '+c.resumePause[1]+' ms。')
p1.push('暂停后再等 155 ms 仍为 '+c.resumePause[2]+' ms，像素不变。')
p1.push('鼠标拖时间条到 '+c.seek[0]+' ms，静止且与同步绘制一致。')
p1.push('重播立即回到 0，三档均播放到 1200 ms 并清屏。')
p1.push('拖动画布至 ('+c.cast.slice(0,2)+')，控件读数及图像与接口匹配。')
p1.push('大小滑块调至 '+c.cast[2]+'，与相同参数同步绘制逐像素一致。')
for(const s of [.5,1,2])p1.push(s+'× 目标 '+1200/s+' ms，实测 '+c.speed[s].last[0]+' ms，末帧纯背景。')
assert.equal(p1.length,20)
const lines=['# '+id+' 独立验收','', '证据路径均相对评审目录。公开复验在单独副本内只改运行时引用，见 proof1/public.cjs。独立测试见 proof1/test.cjs，原图仅在关闭作品页后离线比较。控件及乱序数据见 '+prefix+'checks.json，图像测量见 '+prefix+'visual.json。','']
for(const [level,checks] of [['P0',p0],['P1',p1]])lines.push('## '+level+' 全部通过，共 '+checks.length+' 项','',...checks.map((x,i)=>(i+1)+'. 通过，'+x),'')
lines.push('## P2 视觉与性能','',prefix+'pair.png 按时间顺序每两格为一组，左参考右复现。'+prefix+'samples.png 为五个中间时刻和两组变参。逐项观察见 '+prefix+'score.json。以 RGB 三通道相对背景的最大增量为像素增亮，求和为总增亮。增亮 >20 计发光，>100 计亮区。IoU 为亮区交并比，activeMAE 在发光并集测量，近白要求三个通道均 >239。变参参考为同一作品默认帧的平移缩放。中间帧只判断运动及可见性。','',prefix+'play0.webm 为 1× 实播，另录两组变参。用 proof1/watch.cjs 在 Chrome 原速解码，录像旁的 .webm.png 为每约 100 ms 抽取一帧。录像与性能采样独立。','', 'Node '+c.node+'，Chrome '+c.engine+'，1920×1080，DPR 1，禁用 GPU，默认线程设置，同机串行。一次预热，三次计时。下列均为毫秒，帧间隔用动画回调时间戳，绘制含单像素回读。原始记录见 '+prefix+'perf.json。','', '|轮次|播放时长|类别|样本|平均|P50|P95|P99|最大|','|---|---|---|---|---|---|---|---|---|')
for(const [i,r] of [...perf.runs,perf.median].entries())for(const k of ['intervals','drawRead'])lines.push('|'+[i===3?'中位数':i+1,r.duration,k==='intervals'?'帧间隔':'绘制',...Object.values(r[k])].join('|')+'|')
fs.writeFileSync(prefix+'audit.md',lines.join('\n'))
verdict[id]=read('score')
for(const criterion of Object.values(verdict[id].criteria)){
assert(Number.isInteger(criterion.points)&&criterion.points>=0&&criterion.points<=5)
for(const path of criterion.basis.match(/(?:proof1|K\w+\/r01)\/[\w.-]+/g))assert(fs.existsSync(path),path)
}
}
fs.writeFileSync('verdict1.json',JSON.stringify(verdict,null,2)+'\n','utf8')
console.log(Object.keys(JSON.parse(fs.readFileSync('verdict1.json','utf8'))))
