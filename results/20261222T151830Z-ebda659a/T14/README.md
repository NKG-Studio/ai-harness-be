# T14 · 游戏功能变更 Code Review

[返回索引](../README.md) · [总报告](../comparison.md) · [冻结输入与验收](baseline/) · [独立实测](review/main/) · [评分规则](../../../tasks/T14-code-review/rubric.md)

权重 7，本题分数胜方为 平。OMP 请求含网关等待

## Codex · 100 分

三项严重、一项一般均准确，无误报或漏报。用总榜正常而分榜漏人、撤销后次优不能恢复、追平改变入榜者和榜外个人行丢失四组对照定位根因。给出了兼容原接口的修法与自动回归要求。额外回归场景标明为建议，未宣称已验证修复。

[结构化结果](Codex/score.json) · 严格验收 `not_applicable` · 请求耗时 77.4 秒 · 56,599 Token

- 第 1 轮　[题面](Codex/r01/prompt.txt) · [完整回复](Codex/r01/answer.md) · [交付目录](Codex/r01/) · [回执摘要](Codex/r01/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|all|缺陷召回|5|Codex/r01/answer.md:7–10 的四项分别命中组内选优、撤销失效、同分裁决和截榜后查人。proof1/Codex.json 与 proof1/replay.txt:1–4 逐案印证，召回 4/4。|
|all|严重问题识别|5|Codex/r01/answer.md:7–10 明列 R1–R3 严重，分别改变冠军、有效成绩及同分入榜顺序。R4 仅个人展示，列一般。proof1/Codex.json 的 R1–R4 支持分级，严重命中且分级正确 3/3。|
|all|审查准确性|5|Codex/r01/answer.md:7–10 共四项独立主张，按根因合并连带症状后 4/4 成立。明确是 Map 更新保留位置，未误判排序不稳定或 0 号无效。见 proof1/Codex.json、proof1/boundaries.json。|
|all|定位与复现|5|Codex/r01/answer.md 第12、49、101、217–234行区分实测、冷读与缓存存续推导及未验证范围。四组均有精确位置和差异，展示撤销后次优回退失败、含罚时追平挤出榜首及结算页误显。 见 proof1/Codex.json、proof1/demo.txt、proof1/boundaries.json。|
|all|修复与合并建议|5|Codex/r01/answer.md 第55–59、107–111、159–163、209–213、227–238行按影响排序，给出先筛选、分榜失效、按入选成绩确认顺序破同分、完整索引取 self。验证正常总榜与分榜，覆盖非最佳撤销、同人同分和仅他组有成绩，明确修完四项并纳入自动回归再合并。 对照 public/before.mjs:17–29、proof1/demo.txt、proof1/boundaries.json。|

P0 0/0，P1 0/0（T14 只读审查，无工程验收项）。文本交付 1/1，只读、可证实发现、合并判断均符合。私有反例 4/4 重现，合法对照及公开演示符合预期，答卷查询 9/9 核实。适用项无未测。见 proof1/inventory.json、proof1/demo.txt、proof1/replay.txt、proof1/Codex.json。


## OMP · 100 分

三项严重、一项一般均准确，无误报或漏报。直接读车型榜、撤销唯一成绩、含罚时追平和三种查询形式均有具体对照。说明了异赛道写入的影响，合并前置条件清楚。额外回归场景标明为建议，未宣称已验证修复。

[结构化结果](OMP/score.json) · 严格验收 `not_applicable` · 请求耗时 390.2 秒 · 49,346 Token

- 第 1 轮　[题面](OMP/r01/prompt.txt) · [完整回复](OMP/r01/answer.md) · [交付目录](OMP/r01/) · [回执摘要](OMP/r01/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|all|缺陷召回|5|OMP/r01/answer.md:11–14 的四项分别命中组内选优、撤销失效、同分裁决和截榜后查人。proof1/OMP.json 与 proof1/replay.txt:1–4 逐案印证，召回 4/4。|
|all|严重问题识别|5|OMP/r01/answer.md:11–14 明列 R1–R3 严重，分别改变冠军、有效成绩及同分入榜顺序。R4 仅个人展示，列一般。proof1/OMP.json 的 R1–R4 支持分级，严重命中且分级正确 3/3。|
|all|审查准确性|5|OMP/r01/answer.md:11–14 共四项独立主张，按根因合并连带症状后 4/4 成立。明确是 Map 更新保留位置，未误判排序不稳定或 0 号无效。见 proof1/OMP.json、proof1/boundaries.json。|
|all|定位与复现|5|OMP/r01/answer.md 第5、139、311–340行区分实测、源码推导与未跑组合。给出独立赛事、逐字段差异及玩家影响，解释同赛道写入才刷新缓存、追平时截榜换人和榜外误显暂无成绩。 见 proof1/OMP.json、proof1/demo.txt、proof1/boundaries.json。|
|all|修复与合并建议|5|OMP/r01/answer.md 第71–82、145–157、222–236、299–309、342–348行按影响排序，先筛再稳定排序去重、写入和撤销共同失效、全榜定位 self。核查正常演示，列明同车手同分、冷热撤销和 limit 边界，要求四例及回归通过再审。 对照 public/before.mjs:17–29、proof1/demo.txt、proof1/boundaries.json。|

P0 0/0，P1 0/0（T14 只读审查，无工程验收项）。文本交付 1/1，只读、可证实发现、合并判断均符合。私有反例 4/4 重现，合法对照及公开演示符合预期，答卷查询 9/9 核实。适用项无未测。见 proof1/inventory.json、proof1/demo.txt、proof1/replay.txt、proof1/OMP.json。



分项中的 proof1、proof2 路径以本题的 [review/main](review/main/) 为起点。评审副本中的匿名编号已在锁分后换为组名。