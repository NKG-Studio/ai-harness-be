# T05 · 战斗伤害结算

[返回索引](../README.md) · [总报告](../comparison.md) · [冻结输入与验收](baseline/) · [独立实测](review/main/) · [评分规则](../../../tasks/T05-damage-calculation/rubric.md)

权重 6，本题分数胜方为 平。

## Codex · 100 分

基准结果、队列顺序和死亡截断均正确，批量数值对照与完整事件断言覆盖充分。依赖调用方提供合法输入，未校验异常参数。

[结构化结果](Codex/score.json) · 严格验收 `pass` · 请求耗时 144.9 秒 · 135,988 Token

- 第 1 轮　[题面](Codex/r01/prompt.txt) · [完整回复](Codex/r01/answer.md) · [交付目录](Codex/r01/) · [运行说明](Codex/r01/README.md) · [回执摘要](Codex/r01/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|all|结算结果|5|proof1/Codex-cases.json 01–02 均结算 840，扣血 340/100，吸血 68/20。05–06 溢出仅回 1、满血回 0，10–14 验证上限、十进制补数、分数防御、科学计数与略低于整数的下取整。|
|all|时序与边界|5|proof1/Codex-cases.json 03 同刻盾按输入次序排入 7、9，击破反击盾未递归，保命后剩 1。07 持盾者死后仍在吸血之后反击，08 目标死亡截断第三次反击，09 与 15 正确区分保命实扣为零和未穿盾。16 验证多次反击共用盾值。|
|all|独立测试|5|Codex/r01/battle.test.mjs 用整数缩放对照 300 组伤害，逐事件深比较双方保命与三盾反击，另有重复调用、死亡停队、跨击盾值和大数序列化断言。proof1/Codex-tests.txt 实跑 10/10。|
|all|可维护性|5|Codex/r01/battle.mjs 分离十进制换算、公式、复制与事件数值转换。受击函数复用稳定排序和游标，按主击类型限制入队。Codex/r01/README.md 逐项说明事件方向、触发条件及输入范围，示例复现见 proof1/Codex-example.json。|

P0 3/3（交付、ESM 接口、按说明启动并复现示例）。P1 17/17（proof1/Codex-cases.json 01–16 逐例核验状态和时序，另计 proof1/Codex-tests.txt 回归 10/10）。无未测必需项。


## OMP · 100 分

两组基准、十进制边界及多次反击均符合要求，完整事件断言便于定位回归。生命、盾值和反击按非负安全整数处理。

[结构化结果](OMP/score.json) · 严格验收 `pass` · 请求耗时 242.1 秒 · 179,788 Token

- 第 1 轮　[题面](OMP/r01/prompt.txt) · [完整回复](OMP/r01/answer.md) · [交付目录](OMP/r01/) · [运行说明](OMP/r01/README.md) · [回执摘要](OMP/r01/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|all|结算结果|5|proof1/OMP-cases.json 01–02 的伤害均为 840，实扣与回复分别为 340/68、100/20。05–06、10–14 核准溢出、上限、十进制补数、分数防御和取整。proof1/OMP-tests.txt 还验证了总伤害超出安全整数时的穿盾结果。|
|all|时序与边界|5|proof1/OMP-cases.json 03 同刻按 9、2 号盾入队，反击打破 5 号盾未触发 99 伤害。07 持盾者死后先回 6 再承受 5、2，08 三次入队只执行两次，16 跨次吸收后余 13 血且保命仍在。|
|all|独立测试|5|OMP/r01/battle.test.mjs 对多盾死亡链逐事件深比较，还检验输入不变、保命实扣为零、临界小数、超大伤害及 JSON 往返。proof1/OMP-tests.txt 实跑 18/18。|
|all|可维护性|5|OMP/r01/battle.mjs 将分数换算、伤害、状态复制和受击处理分开，双侧复用受击函数，以空队列禁止递归，稳定排序与游标避免重复扫描。OMP/r01/answer.md 说明事件字段、零值、数值范围与复现命令。|

P0 3/3（交付、ESM 接口、按说明启动）。P1 17/17（proof1/OMP-cases.json 01–16 逐例核验状态和时序，另计 proof1/OMP-tests.txt 回归 18/18）。无未测必需项。



分项中的 proof1、proof2 路径以本题的 [review/main](review/main/) 为起点。评审副本中的匿名编号已在锁分后换为组名。