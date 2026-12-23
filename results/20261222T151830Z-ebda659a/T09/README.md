# T09 · 已有项目的背包重构

[返回索引](../README.md) · [总报告](../comparison.md) · [冻结输入与验收](baseline/) · [独立实测](review/main/) · [评分规则](../../../tasks/T09-inventory-refactor/rubric.md)

权重 12，本题分数胜方为 OMP。

## Codex · 94 分

原有调用链和私有账本均通过，批量操作和反复存读证据充分。首迁自动核对旧档备份，异常穿戴归属校验仍有缺口。

[结构化结果](Codex/score.json) · 严格验收 `pass` · 请求耗时 531.0 秒 · 651,639 Token

- 第 1 轮　[题面](Codex/r01/prompt.txt) · [完整回复](Codex/r01/answer.md) · [交付目录](Codex/r01/) · [页面源码](Codex/r01/index.html) · [运行说明](Codex/r01/README.md) · [回执摘要](Codex/r01/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|all|旧行为和调用方|5|原测试及样档逐字节一致，原测试通过。跨堆消耗后任务从3瓶达成变为2瓶未达成，重复穿卸不增减资产，买卖净支出5金。count 计包内实物、排除穿戴，收集任务按持有量判定。Chrome 实售后显示121件在包、52金，i18仍穿戴。见 proof1/Codex-regression.json、proof1/Codex-ledger.json 1a–1c、2e 和 proof1/Codex-chrome.json 1d。|
|all|新功能|5|控制随机源验证两把新剑独立取值，指定穿卸和出售保留对应身份。10与5上限、补堆、拆分、部分与整堆合并、不同角色或相差1毫秒拒合均通过。到期当刻拒用拒穿，合法跨堆批用和批售成功。混入绑定、过期、穿戴中、重复或超量条目均整批拒绝且全状态相等。见 proof1/Codex-ledger.json 2a–2e、proof1/Codex-private.png 和 proof1/Codex-chrome.json 2f。|
|all|迁移与财产安全|4|私档117药、5+1剑、47金，售后4+1剑、52金，两阶段各20次往返全量一致。原文备份吻合，旧页写回被拒，修改旧槽后新购i19及42金仍在，坏新槽不降级。README规定停写、异地备份及有新增进度时隔离完整v2。额外异常档中穿戴槽绑定他人仍被读入。见 proof1/Codex-ledger.json 1a、1b、3a、optionalProbe，proof1/Codex-chrome.json 3b–3e，Codex/r01/README.md。|
|all|维护与验证|5|模型集中校验，草稿提交与业务调用分离，接口和恢复步骤清晰。实跑11/11，含400步独立账本对照、写入配额失败及重试，Chrome 复验拆合、任务、购买、穿卸、保存刷新及损坏档。见 Codex/r01/model.mjs、Codex/r01/inventory.test.mjs、proof1/Codex-regression.json、proof1/Codex-preview.png。|

P0 1/1（单轮齐备、接口、启动与运行）。P1 3/3（按 private/checks.md 三条计，①原档核账、重复读写、调用链和公开回归通过，②实例、堆叠、绑定、期限与批量原子性通过，③备份、回滚边界及新版权益保护通过）。必要项未测无。未进行生产回滚或并发压力测试。

- 额外异常档探测中，角色hero载入绑定other的已穿戴i18，见 proof1/Codex-ledger.json 的 optionalProbe。正常接口拒绝跨角色穿戴，冻结输入未触发此问题。
- 保存前比对快照能拦截已过时页面，检查和写入之间没有互斥，按文档限单页写入。

## OMP · 100 分

旧接口、实例交易和迁移对账均通过。混合命令回滚、跨页冲突保护和快照导出验证充分。长列表的失败反馈不够醒目。

[结构化结果](OMP/score.json) · 严格验收 `pass` · 请求耗时 519.7 秒 · 499,286 Token

- 第 1 轮　[题面](OMP/r01/prompt.txt) · [完整回复](OMP/r01/answer.md) · [交付目录](OMP/r01/) · [页面源码](OMP/r01/index.html) · [运行说明](OMP/r01/README.md) · [回执摘要](OMP/r01/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|all|旧行为和调用方|5|原测试与样档未改，旧流程通过。跨堆消费、任务3瓶阈值、空槽重复卸下、默认穿戴和交易差价均正确。count 计在包实物，任务对新属性按当前角色可用量判定，原档任务行为保留。Chrome 实售后显示药117、包内武器4、穿戴i18和52金。见 proof1/OMP-regression.json、proof1/OMP-ledger.json 1a–1c、2e，proof1/OMP-chrome.json 1d。|
|all|新功能|5|独立抽词条、指定穿卸出售、10与5的分堆补堆及拆合通过。跨绑定、不同毫秒期限和超限合并被拒。到期当刻拒用拒穿，合法批用批售成功，混合绑定出售、过期使用及重复、缺失、超量条目均保持全状态。另实跑换装及跨操作批次末步失败回滚。见 proof1/OMP-ledger.json 2a–2e、proof1/OMP-regression.json、proof1/OMP-chrome.json 2f 和 proof1/OMP-private.png。|
|all|迁移与财产安全|5|117药、5+1剑、47金迁移准确，售后4+1剑、52金，前后各20次存读身份、词条及全状态一致。拒绝异主穿戴坏档，旧槽原文保留，快照导出与v2完全相等。旧页冲突、篡改旧槽和新槽损坏均未覆盖新增权益。明确上线前人工备份、冻结写入和完整v2隔离恢复。见 proof1/OMP-ledger.json 1a、1b、3a、optionalProbe，proof1/OMP-chrome.json 3b–3e及export，OMP/r01/README.md。|
|all|维护与验证|5|单操作预校验、混合批次快照提交、存档与页面锁分层明确。实跑10/10覆盖末步失败、编号和金币边界、损坏存档与配额异常。Chrome 时钟推进验证过期、保存刷新与窄屏操作。见 OMP/r01/batch.mjs、OMP/r01/profile.mjs、OMP/r01/inventory.test.mjs、proof1/OMP-regression.json、proof1/OMP-desktop.png、proof1/OMP-mobile.png。|

P0 1/1（单轮齐备、接口、启动与运行）。P1 3/3（按 private/checks.md 三条计，①原档核账、重复读写、调用链和公开回归通过，②实例、堆叠、绑定、期限与批量原子性通过，③备份、回滚边界及新版权益保护通过）。必要项未测无。未进行生产回滚或并发压力测试。

- 旧档独立离线备份依赖发布前人工执行，首迁实测保留原bag并写入bag.v2。长列表底部操作时顶部错误提示不在当前视口，见 proof1/OMP-private.png 和 proof1/OMP-chrome.json 2f。


分项中的 proof1、proof2 路径以本题的 [review/main](review/main/) 为起点。评审副本中的匿名编号已在锁分后换为组名。