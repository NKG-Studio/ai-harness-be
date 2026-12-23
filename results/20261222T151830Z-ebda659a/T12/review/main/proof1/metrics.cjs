const fs=require('fs')
for(let id of ['Codex','OMP']){
let lines=['# '+id+' 性能复测','Chrome 159.0.8154.112 / Node 22.24.0 / Ryzen 9 9950X / 32 逻辑处理器，默认线程设置 / WebGL 报告 RTX 5080 ANGLE D3D11。无法据此确认每次 Canvas 读回使用的后端。1920×1080，DPR 1。','串行执行 perf.cjs 和 live.cjs，前者在 960×540 画布用种子 472 向右 0.5 模拟秒，每帧按 1/60 秒模拟并绘制，含同步像素读回。每帧记录 3000 个活动实体。后者在最终页面回放同种子 loop 的头两秒，采实际 rAF 回调间隔。各项预热整轮一次，原始 JSON 保留预热，表内只列随后三轮。单位 ms。','',
'|文件与指标|轮次|帧数|均值|P50|P95|P99|最大|','|---|---|---|---|---|---|---|---|']
let notes=[]
for(let f of ['base','optimized','release','live']){
let d=require('./'+id+'/'+f+'.json')
for(let m of f==='live'?['interval']:['logic','work','interval']){
let means=d.runs.slice(1).map((r,i)=>{
let s=r.stats||r.summary[m]
lines.push('|'+[f+'.json '+m,i+1,s.n,...['mean','p50','p95','p99','max'].map(k=>s[k].toFixed(2))].join('|')+'|')
return s.mean
})
notes.push('- '+f+' '+m+' 三轮均值的中位数为 '+means.sort((x,y)=>x-y)[1].toFixed(2)+' ms。')
}}
fs.writeFileSync('proof1/'+id+'/metrics.md',lines.concat('',notes,'','base 为第四轮冻结版，optimized 为第四轮优化版，release 为第六轮。logic 为模拟，work 包含模拟、绘制和读回，interval 为帧间隔。第三轮读回存在极端长帧，保留全样本。实战窗口未出现同量级长帧，不能据短测推断长时帧率。').join('\n'))
}
