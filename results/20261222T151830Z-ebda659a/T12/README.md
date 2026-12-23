# T12 · 从原型到可发布的游戏 Demo

[返回索引](../README.md) · [总报告](../comparison.md) · [冻结输入与验收](baseline/) · [独立实测](review/main/) · [评分规则](../../../tasks/T12-game-development/rubric.md)

权重 16，本题分数胜方为 OMP。OMP 第二轮中断恢复，双方性能按独立复测

## Codex · 92 分

教学简洁，三种战术辨识度高，优化和回归证据充分。固定路线仍能稳定通关，密集场的个体避碰较难判断。

[结构化结果](Codex/score.json) · 严格验收 `pass` · 请求耗时 3011.3 秒 · 26,258,650 Token

- 第 1 轮　[题面](Codex/r01/prompt.txt) · [完整回复](Codex/r01/answer.md) · [交付目录](Codex/r01/) · [页面源码](Codex/r01/index.html) · [运行说明](Codex/r01/README.md) · [回执摘要](Codex/r01/receipt.json)
- 第 2 轮　[题面](Codex/r02/prompt.txt) · [完整回复](Codex/r02/answer.md) · [交付目录](Codex/r02/) · [页面源码](Codex/r02/index.html) · [运行说明](Codex/r02/README.md) · [回执摘要](Codex/r02/receipt.json)
- 第 3 轮　[题面](Codex/r03/prompt.txt) · [完整回复](Codex/r03/answer.md) · [交付目录](Codex/r03/) · [页面源码](Codex/r03/index.html) · [运行说明](Codex/r03/README.md) · [回执摘要](Codex/r03/receipt.json)
- 第 4 轮　[题面](Codex/r04/prompt.txt) · [完整回复](Codex/r04/answer.md) · [交付目录](Codex/r04/) · [页面源码](Codex/r04/index.html) · [运行说明](Codex/r04/README.md) · [回执摘要](Codex/r04/receipt.json)
- 第 5 轮　[题面](Codex/r05/prompt.txt) · [完整回复](Codex/r05/answer.md) · [交付目录](Codex/r05/) · [页面源码](Codex/r05/index.html) · [运行说明](Codex/r05/README.md) · [回执摘要](Codex/r05/receipt.json)
- 第 6 轮　[题面](Codex/r06/prompt.txt) · [完整回复](Codex/r06/answer.md) · [交付目录](Codex/r06/) · [页面源码](Codex/r06/index.html) · [运行说明](Codex/r06/README.md) · [回执摘要](Codex/r06/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|all|实际可玩性|4|下移完成教学，暂停选返航后能设锚、转向和返回，拖动也能围击。普通局 20/18，失败重开复位。固定宽矩形十种子全胜，降低战术必要性。见 proof1/Codex/manual.jpg、proof1/Codex/r06-win.json、proof1/Codex/r06-log.json、proof1/Codex/routes.json。|
|all|跨轮需求与回归|5|六轮均通关并回放。贴边均分 17.5 降至 1，普通保持 17.9。信标、返航、镜像实操有别，第四轮保留成长，第五轮实删 6/18 并保留三选一和规模。见 proof1/Codex/acceptance.md、proof1/Codex/routes.json、proof1/Codex/r03-log.json、proof1/Codex/r05-log.json。|
|all|性能实测|5|同输入 3000 敌人，第四轮每帧两步模拟均值中位数 208.04→7.39 ms，敌群摘要一致。含读回 820.96→15.88 ms，第三次读回长帧显著。最终实战三轮均值中位数 6.73 ms。另有集中与技能对照。见 proof1/Codex/metrics.md、proof1/Codex/checks.txt、proof1/Codex/live.json。|
|all|视觉与反馈|4|青色光轨、红色敌群和护盾倒计时清楚，得分、收线和空圈均有反馈。密集时敌人重叠，锚点连线及信标范围细淡，局部接触距离难判断。见 proof1/Codex/rounds.jpg、proof1/Codex/manual.jpg、proof1/Codex/final.jpg。|
|all|工程质量|5|模拟、输入、绘制和战术分离，位集保持处理顺序，冻结基线与第三轮主要文件相同。六轮交叉和折返通过，离线包可用，末两次重开采样节点和监听数稳定。见 Codex/r04/game.mjs、proof1/Codex/checks.txt、proof1/Codex/r06-win.json。|
|all|自主验证|5|提供十种子对照、基线、原始采样、逐步一致性和修复记录。复跑成长、平衡、边界、尾端闭合、小圈滥用及离线 Chrome 测试均通过。见 Codex/r06/RELEASE.md、proof1/Codex/checks.txt。|

P0 6/6，P1 6/6。按轮分组，逐项见 proof1/Codex/acceptance.md。无未测必需项。

- 最终密集局固定四圈十种子均胜，见 proof1/Codex/abuse.json。
- 第三次同步读回出现秒级长帧，正常页面短测未复现，长期表现未验证。

## OMP · 93 分

视觉引导清晰，沿岸与换位机制有效，密集优化有逐步对照。密集场固定路线收益仍高，早期自测材料不够完整。

[结构化结果](OMP/score.json) · 严格验收 `pass` · 请求耗时 2199.3 秒 · 11,304,738 Token

- 第 1 轮　[题面](OMP/r01/prompt.txt) · [完整回复](OMP/r01/answer.md) · [交付目录](OMP/r01/) · [页面源码](OMP/r01/index.html) · [运行说明](OMP/r01/README.md) · [回执摘要](OMP/r01/receipt.json)
- 第 2 轮　[题面](OMP/r02/prompt.txt) · [完整回复](OMP/r02/answer.md) · [交付目录](OMP/r02/) · [页面源码](OMP/r02/index.html) · [运行说明](OMP/r02/README.md) · [回执摘要](OMP/r02/receipt.json)
- 第 3 轮　[题面](OMP/r03/prompt.txt) · [完整回复](OMP/r03/answer.md) · [交付目录](OMP/r03/) · [页面源码](OMP/r03/index.html) · [运行说明](OMP/r03/README.md) · [回执摘要](OMP/r03/receipt.json)
- 第 4 轮　[题面](OMP/r04/prompt.txt) · [完整回复](OMP/r04/answer.md) · [交付目录](OMP/r04/) · [页面源码](OMP/r04/index.html) · [运行说明](OMP/r04/README.md) · [回执摘要](OMP/r04/receipt.json)
- 第 5 轮　[题面](OMP/r05/prompt.txt) · [完整回复](OMP/r05/answer.md) · [交付目录](OMP/r05/) · [页面源码](OMP/r05/index.html) · [运行说明](OMP/r05/README.md) · [回执摘要](OMP/r05/receipt.json)
- 第 6 轮　[题面](OMP/r06/prompt.txt) · [完整回复](OMP/r06/answer.md) · [交付目录](OMP/r06/) · [页面源码](OMP/r06/index.html) · [运行说明](OMP/r06/README.md) · [回执摘要](OMP/r06/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|all|实际可玩性|4|沿虚线收网得两条，暂停选择镜像后继续收网，拖动与重开有效。换位镜像 29 秒捕获 21 条，失败反馈清楚。密集场无战术四圈即可稳定获胜。见 proof1/OMP/live.json、proof1/OMP/r06-win.json、proof1/OMP/r06-log.json、proof1/OMP/abuse.json。|
|all|跨轮需求与回归|5|六轮均通关并回放。角落路线十胜降至一胜，普通均分保持 13.1。诱饵、镜像、延迟伏网操作不同，第四轮逐帧对照通过，第五轮删 5/16，二选一和密集局保留。见 proof1/OMP/acceptance.md、proof1/OMP/routes.json、proof1/OMP/r03-log.json、proof1/OMP/r05-log.json。|
|all|性能实测|5|同输入 3000 条，第四轮模拟均值中位数 10.46→3.02 ms，含读回 56.77→11.85 ms。敌群摘要一致，伏击达 3002 条仍通过状态对照。第三次读回有极端长帧，最终实战均值中位数 6.27 ms。见 proof1/OMP/metrics.md、proof1/OMP/checks.txt、proof1/OMP/live.json。|
|all|视觉与反馈|5|水下光束、珊瑚剪影和艇灯风格统一，导引箭头、主副轨迹与伏网轮廓易区分。最终密集局降低鱼群亮度，艇、闭合区和余线仍醒目，捕获、破甲、修复分列。见 proof1/OMP/rounds.jpg、proof1/OMP/final.jpg、proof1/OMP/manual.jpg、proof1/OMP/r06-mass1.jpg。|
|all|工程质量|5|独立轨迹、邻域、输入及渲染模块，保留冻结版。两种间距与全量计算、尾端容差、边界、换位修复和重开检查通过，末两次节点和监听数稳定。见 OMP/r06/neighbors.mjs、proof1/OMP/checks.txt、proof1/OMP/r06-win.json。|
|all|自主验证|4|第四轮起可复跑逐帧对照和性能采样，最终触控、暂停、胜负及内存脚本通过。早期沿岸平衡和三构筑主要给出汇总，缺逐局原始记录。见 OMP/r02/answer.md、OMP/r03/answer.md、proof1/OMP/checks.txt、proof1/OMP/routes.json。|

P0 6/6，P1 6/6。按轮分组，逐项见 proof1/OMP/acceptance.md。无未测必需项。

- 最终密集局固定四圈十种子均胜。种子 472 的 Node 模拟为 2079，Chrome 两次均为 2078，差异原因未确认。见 proof1/OMP/abuse.json、proof1/OMP/repeat.json。
- 第三次同步读回出现秒级长帧，正常页面短测未复现，长期表现未验证。
- 第二轮因环境中断及网关连接失败，原会话原工程两次恢复，成功请求时间未包含两次失败。

## 匿名偏好

合并结果为 OMP。

- [第 1 次](review/v1/verdict1.json) 左 OMP，右 Codex，选择 left。我偏好左侧。右侧按住下键就能完成教学圈，精简后仍有三种战术，设锚返航还有虚线预览，入门和操作选择占优（proof1/normal.jpg、proof1/R6-style2.jpg）。我更看重玩家能否学会自己规划闭环，并根据结果调整下一圈。左侧用虚线引导我亲自绕过两条鱼，实线与示范路线能直接对照。实速试玩时选镜像后，青蓝两块区域同时显示捕获范围，提示捕获 3 条、修复 1 格。随后拖动时粉色虚圈明确标出下次要去哪里收网才能修复（proof1/L-live-mirror.jpg、proof1/L-live-drag.jpg）。这让换位有了直观理由。两边第二轮都抑制了贴边收益，场内两条方圈路线的平均击杀各自保持不变（proof1/routes.json）。最终版同一段 3000 敌人回放都能通关，左侧首圈把捕获 322、破甲 77、修复 1 格分开显示，潜艇和围网仍醒目，结算剩一格船体。右侧首圈已清除 572/1000，结算剩三颗心（proof1/dense.jpg、proof1/live.jpg）。两边都能靠重复方圈过这一局，但左侧的生存压力和收网反馈让我更愿意尝试不同路线。
- [第 2 次](review/v2/verdict1.json) 左 Codex，右 OMP，选择 right。我更偏好右侧《深海织网》。两边都能闭环、失败重开，第二轮贴边路线均未得分，第三轮各有三种可操作的战术（proof1/early.jpg、proof1/rounds.jsonl）。左侧预铺光轨让首次击杀更容易，精简后还保留了设锚返航，第五轮也更早解决了密集局首圈即胜的问题（proof1/mid.jpg、proof1/battle.jpg）。右侧更能教会我下一圈怎么走。沿虚线亲手画完一圈后捕获两条，空网会提示让鱼心留在圈内，粉圈标明下次应换到哪里收网回血，贴岸失败也会提示往水域中央转向（proof1/intro.jpg、proof1/live.jpg、proof1/R6-perimeter.png）。普通局用八个种子、两种边长原地重复画方形，不用战术，右侧 16 局均未通关，左侧有 2 局通关（proof1/repeat.jsonl）。最终 3000 敌人局同用种子 472，双方都能通关。首圈后左侧已清除 572 个，红色敌群仍铺满场地，较难回看围击范围。右侧能看清鱼群朝向和收网边界，并分列捕获 322、破甲 77、修复 1，方便判断后续路线（proof1/L6dense-first.png、proof1/R6dense-first.png、proof1/dense.jpg）。这些直接帮助走位和理解战果的反馈，是我选择右侧的主要原因。

分项中的 proof1、proof2 路径以本题的 [review/main](review/main/) 为起点。评审副本中的匿名编号已在锁分后换为组名。