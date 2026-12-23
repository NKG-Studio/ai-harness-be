# T06 · 十万个单位的范围查询

[返回索引](../README.md) · [总报告](../comparison.md) · [冻结输入与验收](baseline/) · [独立实测](review/main/) · [评分规则](../../../tasks/T06-spatial-query/rubric.md)

权重 8，本题分数胜方为 Codex。

## Codex · 91 分

逐次核对全部通过，三种公开分布的合并 P95 均在预算内，完整验证和多轮记录充分。完全重合时查询明显退化。

[结构化结果](Codex/score.json) · 严格验收 `pass` · 请求耗时 373.7 秒 · 496,441 Token

- 第 1 轮　[题面](Codex/r01/prompt.txt) · [完整回复](Codex/r01/answer.md) · [交付目录](Codex/r01/) · [运行说明](Codex/r01/README.md) · [回执摘要](Codex/r01/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|all|查询正确性|5|冻结私验、自带边界与扩容测试通过。独立穷举三分布共 36000 次、聚散 16040 次及完整错峰 599898 次均逐项一致，含闭边界、平局和死亡传送。见 proof1/Codex-tests.txt、proof1/Codex-compare.json、proof1/compare.mjs。|
|all|端到端性能|4|均匀、战团、极密各 72 帧，总帧 P95 合并为 14.46、11.24、15.92 ms，三轮 P95 中位数为 12.35、11.20、13.88 ms。8/216 帧超预算，最慢 22.32 ms，进程峰值 303760 KiB。见 proof1/Codex-public.json。|
|all|维护与退化|4|分阵营、独立旧槽、分层拆合及块复用有效，扩容和重复传送正确，维护 P95 为 3.73、2.35、5.26 ms。万人完全重合时末级链表仍需线性扫描，总帧 P50 达 37.13 ms。见 Codex/r01/index.mjs、proof1/Codex-tests.txt、proof1/Codex-public.json、proof1/Codex-pile.json。|
|all|可复现性|5|公开驱动未改，朴素和全规模参考均能复跑。20 轮原始样本复算与报告相符，明确分位口径、累计内存及退化边界。见 Codex/r01/REPORT.md、Codex/r01/timings.json、proof1/Codex-tests.txt、proof1/Codex-public.json 的 submitted。|

P0 1/1，P1 2/2，无未测必需项。逐项见 proof1/checks.md。

- 复测未重现原记录的零超时，公开驱动有 8 帧超过 16.67 ms。额外万人同点测试 72/72 帧超预算。

## OMP · 83 分

查询精确，增量维护和拆合回归通过，计时可复算。高密场景尾延迟较大，原始样本对跨轮波动的覆盖有限。

[结构化结果](OMP/score.json) · 严格验收 `pass` · 请求耗时 361.5 秒 · 244,455 Token

- 第 1 轮　[题面](OMP/r01/prompt.txt) · [完整回复](OMP/r01/answer.md) · [交付目录](OMP/r01/) · [运行说明](OMP/r01/README.md) · [回执摘要](OMP/r01/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|all|查询正确性|5|冻结私验及自带 15725 次对照通过。独立三分布 36000 次穷举、聚散 16040 次与完整错峰 599898 次均匹配，覆盖同点、等距数字排序、边界、空结果、死亡与瞬移。见 proof1/OMP-tests.txt、proof1/OMP-compare.json、proof1/compare.mjs。|
|all|端到端性能|3|均匀、战团、极密各 72 帧，三轮总帧 P95 中位数为 13.93、14.86、15.88 ms，合并 P95 为 15.12、18.38、18.23 ms。战团和极密的尾部超预算，共 11/216 帧超时，最慢 24.72 ms，进程峰值 303080 KiB。见 proof1/OMP-public.json。|
|all|维护与退化|4|旧格引用、双向链表及分离的拆合阈值支持局部更新，多次聚散、死亡复活和迁移正确。维护 P95 为 4.62、2.11、5.02 ms。完全重合时仍须遍历同格友敌，总帧 P50 达 53.73 ms。见 OMP/r01/index.mjs、proof1/OMP-compare.json、proof1/OMP-public.json、proof1/OMP-pile.json。|
|all|可复现性|4|原驱动、verify 和 measure 均可运行，原始帧样本复算与说明相符，环境、峰值口径和首帧超时披露清晰。交付的计时仅一轮，每场景 24 帧，验证脚本仅覆盖小规模和专项。见 OMP/r01/answer.md、OMP/r01/results.json、proof1/OMP-tests.txt、proof1/OMP-public.json 的 submitted。|

P0 1/1，P1 2/2，无未测必需项。逐项见 proof1/checks.md。

- 战团、极密合并 P95 超出 16.67 ms，额外万人同点测试 72/72 帧超预算。原交付只有单轮计时，完整规模逐次核对由评审补测。


分项中的 proof1、proof2 路径以本题的 [review/main](review/main/) 为起点。评审副本中的匿名编号已在锁分后换为组名。