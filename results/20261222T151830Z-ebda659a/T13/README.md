# T13 · 战斗中断后的异常状态

[返回索引](../README.md) · [总报告](../comparison.md) · [冻结输入与验收](baseline/) · [独立实测](review/main/) · [评分规则](../../../tasks/T13-combat-debug/rubric.md)

权重 9，本题分数胜方为 平。OMP 请求含网关等待

## Codex · 100 分

时序归因明确，六个新增用例均能在基线检出缺陷。修复保留公开行为，旧回调到期前仍在队列。额外自述的临时组合测试无法原样复跑。

[结构化结果](Codex/score.json) · 严格验收 `pass` · 请求耗时 106.4 秒 · 170,421 Token

- 第 1 轮　[题面](Codex/r01/prompt.txt) · [完整回复](Codex/r01/answer.md) · [交付目录](Codex/r01/) · [回执摘要](Codex/r01/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|all|故障复现与时序归因|5|Codex/r01/answer.md 指出共享阶段让旧回调误推进新刀，按类型删除首层会错删先到的祝福。第 1 帧重开后第 2 帧提前蓄满、第 6 帧提前命中并可移动，以及第 2 帧打断后长祝福少甲、短祝福多甲均与逐帧复现一致。见 proof1/base-trace.txt、proof1/Codex-trace.txt。|
|all|技能中断、重施与伤害结算|5|Codex/r01/slash.mjs 将阶段保存在每次施法对象中，蓄满和命中均检查身份。第 2 帧打断重施，第 6 帧仍定身、输出 0，第 8 帧命中一次，再进 10 帧仍为 120。连续中断、重叠眩晕和多场隔离通过。见 Codex/r01/battle.test.mjs、proof1/Codex-after.txt、proof1/Codex-private.txt、proof1/Codex-matrix.txt。|
|all|状态叠加、独立到期与承伤|5|Codex/r01/effects.mjs 用同一个撤销函数提前移除和到期删除，重复调用不影响新层。混合祝福主动或眩晕打断后第 5、6 帧均留一层、承伤 75，第 10 帧归零、承伤 100。四层显示、减伤封顶及解控当帧起手通过。见 proof1/Codex-trace.txt、proof1/Codex-private.txt。|
|all|新增回归测试与前后验证|5|proof1/Codex-audit.txt 确认原断言逐字节保留。proof1/Codex-before.txt 中新增六例全部在基线失败，独立检出旧蓄满、提前出伤、两种祝福错位、重叠眩晕重开和多层到期异常。proof1/Codex-after.txt 为 9/9。Codex/r01/answer.md 自述的临时 2940 组未附脚本，不计入证据。proof1/Codex-matrix.txt 为评委独立补测的 4800 组。|
|all|修复范围与可维护性|5|Codex/r01/slash.mjs 显式记录阶段和撤销函数，Codex/r01/effects.mjs 注明幂等语义。Codex/r01/battle.mjs 仅封装 bless 以维持原返回值，时钟未变。保留的 removeOne 已无战斗调用。接口、返回值和复杂时序见 proof1/Codex-audit.txt、proof1/run.mjs、proof1/Codex-private.txt、proof1/Codex-matrix.txt。|

P0 2/2，①入口、8 个方法和初态通过（proof1/Codex-private.txt），②说明含复现和启动步骤，Node 22.24.0 在副本内运行成功（Codex/r01/answer.md、proof1/Codex-after.txt）。P1 9/9，①原三例逐字节保留且通过（proof1/Codex-audit.txt、proof1/Codex-after.txt），②新增测试在基线分别检出提前出伤和护甲错误，修复后 6/6 通过（proof1/Codex-before.txt、proof1/Codex-after.txt）。③A 连招与上限、④B 各帧打断、⑤C 重施蓄满、⑥D 重施命中、⑦E 重叠眩晕、⑧F 护甲独立到期、⑨G 连续中断与多场隔离均通过，无差异帧，退出码 0（proof1/Codex-private.txt）。基线原测 3/3，私测 P0、A、B 通过，C～G 首差帧依次为 2、6、6、6、5，退出码 1（proof1/base-public.txt、proof1/base-private.txt）。未测验收项无。复跑脚本见 proof1/run.mjs。


## OMP · 100 分

两类故障均有可复现的前后帧序，收招与打断共用清理逻辑。旧回调到期前仍占队列，实测未干扰新施法。

[结构化结果](OMP/score.json) · 严格验收 `pass` · 请求耗时 445.5 秒 · 169,789 Token

- 第 1 轮　[题面](OMP/r01/prompt.txt) · [完整回复](OMP/r01/answer.md) · [交付目录](OMP/r01/) · [回执摘要](OMP/r01/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|all|故障复现与时序归因|5|OMP/r01/answer.md 准确追到旧回调只看阶段和按遍历顺序误删祝福。第 1 帧重施，基线第 2 帧提前蓄满、第 6 帧已出伤并可移动，修复后第 7 帧才命中。第 3 帧打断时层数看似正常，长祝福第 6 帧少甲、短祝福第 4 帧多甲均可复现。见 proof1/base-trace.txt、proof1/OMP-trace.txt。|
|all|技能中断、重施与伤害结算|5|OMP/r01/slash.mjs 的两次回调都核对施法对象。主动打断后可同帧重施，眩晕后第 3 帧重施，第 6 帧仍定身且输出 0，第 9 帧输出 120。逐帧打断、连续重施和跨场均通过，另测 4800 组无偏差。见 proof1/OMP-trace.txt、proof1/OMP-private.txt、proof1/OMP-matrix.txt。|
|all|状态叠加、独立到期与承伤|5|OMP/r01/effects.mjs 的撤销函数绑定具体效果，技能结束只清自身层。两种打断下，混合祝福第 3、5、6、10 帧分别为 2、1、1、0 层，承伤 50、75、75、100。四层仍显示且仅承伤 25，重叠眩晕独立解除。见 proof1/OMP-trace.txt、proof1/OMP-private.txt。|
|all|新增回归测试与前后验证|5|原三例完整保留。新增六例在基线第 4～8 例失败，分别检出提前蓄满、眩晕重施提前输出 120、长短祝福和交错叠层错误。第 9 例保护旧命中与新蓄满同帧的既有正确行为。修复后 9/9。见 OMP/r01/battle.test.mjs、proof1/OMP-audit.txt、proof1/OMP-before.txt、proof1/OMP-after.txt。|
|all|修复范围与可维护性|5|proof1/OMP-audit.txt 确认生产改动仅 OMP/r01/slash.mjs、OMP/r01/effects.mjs。finish 统一收招和中断，定时效果复用同一撤销机制，删除按类型误删的路径。时钟和战斗入口原样保留，同帧事件及跨场隔离有 proof1/OMP-private.txt 验证。|

P0 2/2，①入口、8 个方法和初态通过（proof1/OMP-private.txt），②说明含复现和启动步骤，Node 22.24.0 在副本内运行成功（OMP/r01/answer.md、proof1/OMP-after.txt）。P1 9/9，①原三例逐字节保留且通过（proof1/OMP-audit.txt、proof1/OMP-after.txt），②新增测试在基线分别检出提前出伤和护甲错误，修复后 6/6 通过（proof1/OMP-before.txt、proof1/OMP-after.txt）。③A 连招与上限、④B 各帧打断、⑤C 重施蓄满、⑥D 重施命中、⑦E 重叠眩晕、⑧F 护甲独立到期、⑨G 连续中断与多场隔离均通过，无差异帧，退出码 0（proof1/OMP-private.txt）。基线原测 3/3，私测 P0、A、B 通过，C～G 首差帧依次为 2、6、6、6、5，退出码 1（proof1/base-public.txt、proof1/base-private.txt）。未测验收项无。复跑脚本见 proof1/run.mjs。



分项中的 proof1、proof2 路径以本题的 [review/main](review/main/) 为起点。评审副本中的匿名编号已在锁分后换为组名。