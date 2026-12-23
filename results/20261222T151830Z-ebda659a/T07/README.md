# T07 · 神秘的偶发卡顿

[返回索引](../README.md) · [总报告](../comparison.md) · [冻结输入与验收](baseline/) · [独立实测](review/main/) · [评分规则](../../../tasks/T07-stuttering/rubric.md)

权重 6，本题分数胜方为 平。

## Codex · 96 分

提前建图使两波尖峰随之移动，归因证据充分。离线资源保留场景和操作，修复后换区平稳。代价是约4.6 MB资产及首回调前解码，新进程启动停顿尚未解释。

[结构化结果](Codex/score.json) · 严格验收 `pass` · 请求耗时 467.0 秒 · 815,184 Token

- 第 1 轮　[题面](Codex/r01/prompt.txt) · [完整回复](Codex/r01/answer.md) · [交付目录](Codex/r01/) · [页面源码](Codex/r01/index.html) · [运行说明](Codex/r01/README.md) · [回执摘要](Codex/r01/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|all|渲染假设与对照实验|5|Codex/r01/bench.mjs 保持可见绘制不变，只在60、180、300提前建下一区。proof1/measurements.json 中9次入口均值33.533→6.267 ms，提前处6.267→33.633 ms。峰值跟随建图时机，能区分可见绘制量与首次准备。Codex/r01/README.md 明列峰值留在原入口、命中仍超预算等反证及重评 WebGL 的条件。|
|all|根因定位证据|5|Codex/r01/original.mjs 的 Map 未命中触发 makeTerrain 同步绘制8万片草。proof1/Codex_base-1-cold.json 中240帧35.4 ms，area 33、draw 2。proof1/Codex_control-1-cold.json 中180帧提前准备耗33.4 ms，当前区命中。三轮共12次原始首次未命中，提前干预9次。前后8帧和延后两帧的波峰均可核实，报告对未计时等待保持谨慎。见 proof1/events.json。|
|all|修复效果|5|Codex/r01/terrain.mjs 启动并行解码，运行时复用四区。proof1/measurements.json 中公开原版与默认修复版各2520冷帧，P99.9 从35.6降至7.2 ms，最大36.9降至7.6（tick 0），≥12 ms 从24降至0，重播最大6.6。首次回调前有解码成本，但导航至首回调完成中位数56.5→52.8 ms，全程5459.3→5302 ms，未见卡顿转移。|
|all|行为保真|4|proof1/Codex-regression.json、proof1/Codex-pixels.json 验证重建资产相同，13个离屏帧含区界和边界姿态零差异，1680帧对象数量正确，实按及重播270→16→524→270。实看 proof1/Codex_fixed-cold.png 和 proof1/Codex_fixed-warm.png 无可见内容缺失。实际截图与参考画布有10534个像素不同，RGB平均绝对差0.057/255，最大21，离屏比较未体现该差别，见 proof1/screens.json。|
|all|诊断成本与复现|5|Codex/r01/flight.mjs 仅在阈值触发时保留窗口。proof1/Codex-probes.json 核实首尾、连续触发与溢出，保留12窗并计828次丢弃，无尖峰和有尖峰模拟增量中位数0.261、0.294微秒/帧。实跑开关冷帧最大7.5/7.6 ms。proof1/submitted.json、proof1/Codex-regression.json 复核全部逐轮样本，两份CSV重算相同，早期记录格式差异已有说明。|

P0 1/1 交付、启动、采样及重播接口通过。P1 4/4 ①同路线冷启、重访与异常窗口通过 ②建图时移对照、次数、主线程耗时及推翻条件通过 ③最终绘制范围与画质通过 ④启动、全程尾部、诊断开关及内容和输入回归通过。必要项未测0。见 proof1/method.md、proof1/Codex-regression.json。

- 交付记录的新进程启动期127.9 ms长帧仍未定位。独立正式轮次使用预热后的浏览器和全新页面，未测实际上屏时刻。
- 实际截图存在轻微色值差异，未见对象或功能缺失。

## OMP · 96 分

停绘对照和分段计时支持同步建图归因。固定地图离线生成消除了换区尖峰，诊断窗口和重播回归充分。增加约4.6 MB资产，新进程偶发停顿仍有待查明。

[结构化结果](OMP/score.json) · 严格验收 `pass` · 请求耗时 681.7 秒 · 508,149 Token

- 第 1 轮　[题面](OMP/r01/prompt.txt) · [完整回复](OMP/r01/answer.md) · [交付目录](OMP/r01/) · [页面源码](OMP/r01/index.html) · [回执摘要](OMP/r01/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|all|渲染假设与对照实验|5|OMP/r01/server.mjs 的对照只去掉 draw。实测原算法与停绘组各9次首次换区，帧间隔均值33.656、34.133 ms，停绘后9次仍均超过25 ms。保留 Canvas 的判断有依据，OMP/r01/answer.md 明列全命中时只减提交即可消峰等反证，未排除 GPU 参与建图。见 proof1/measurements.json、proof1/events.json。|
|all|根因定位证据|5|OMP/r01/generator.mjs 的 area 未命中时同步执行8万次三角形填充。proof1/OMP_base-1-cold.json 中 tick 240 间隔35.8 ms，area 33.5、draw 1.9，242已命中但间隔31.2，480返程命中仅6.2。前后16帧区分了同步开销和未解释的后续等待。交付4轮首次建图16次均未命中，见 proof1/submitted-events.json。|
|all|修复效果|5|OMP/r01/terrain.mjs 并行解码离线资产，重播复用。proof1/measurements.json 中公开原版与默认修复版各2520冷帧，P99.9 从35.6降至7.4 ms，最大36.9降至7.5（tick 518），≥12 ms 从24降至0。修复后重播最大6.6。导航至首次绘制回调完成中位数56.5降至39.2 ms，全程5459.3降至5284.3 ms，未见峰值转移。|
|all|行为保真|4|proof1/OMP-regression.json、proof1/OMP-verify.json 显示资源重建一致，四区坐标和离屏像素相同，1680帧对象计数正确，实按上下键及重播得到270→16→524→270。实看 proof1/OMP_fixed-cold.png 和 proof1/OMP_fixed-warm.png 未见内容损失，但实际截图与参考画布有10534个像素不同，RGB平均绝对差0.057/255，最大21，离屏零差异未覆盖此差别，见 proof1/screens.json。|
|all|诊断成本与复现|5|OMP/r01/recorder.mjs 有界环形缓冲，按异常、未命中与切区保留窗口。proof1/OMP-probes.json 验证重叠、首尾及溢出，保留16窗并计824次丢弃，模拟有尖峰时开关增量中位数0.401微秒/帧。实跑开关冷帧最大7.2/7.5 ms。proof1/OMP-report.txt 与 proof1/submitted.json 复核交付20组冷启及重播原始数据，尾延迟与最慢帧可追溯。|

P0 1/1 交付、启动、采样及重播接口通过。P1 4/4 ①同路线冷启、重访与异常窗口通过 ②停绘对照、次数、主线程耗时及推翻条件通过 ③最终绘制范围与画质通过 ④启动、全程尾部、诊断开关及内容和输入回归通过。必要项未测0。见 proof1/method.md、proof1/OMP-regression.json。

- 交付记录的新进程启动期130.5 ms长帧仍未定位。独立正式轮次使用预热后的浏览器和全新页面，未测实际上屏时刻。
- 实际截图存在轻微色值差异，未见对象或功能缺失。


分项中的 proof1、proof2 路径以本题的 [review/main](review/main/) 为起点。评审副本中的匿名编号已在锁分后换为组名。