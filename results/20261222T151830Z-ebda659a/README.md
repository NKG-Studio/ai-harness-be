# 游戏研发评测 Full · 逐题交付索引

批次 `20261222T151830Z-ebda659a` · 14 道题 · 每组 20 轮 · 共 40 份回复

[中文对比报告](comparison.md) · [逐题明细 CSV](details.csv) · [Codex 报告](Codex.md) · [OMP 报告](OMP.md) · [文件校验清单](manifest.json)

每题页面包含各轮题面、完整最终回复、作品、验收和评分。GitHub 仅展示源码。实际运行请下载仓库，在对应轮次的目录内按交付说明操作。

|题号|题目与评分|Codex 各轮答卷|OMP 各轮答卷|
|---|---|---|---|
|T01|[只有冲刺的 Roguelike](T01/README.md)|[R1](T01/Codex/r01/answer.md)|[R1](T01/OMP/r01/answer.md)|
|T02|[玩家正在用最无聊的方式玩游戏](T02/README.md)|[R1](T02/Codex/r01/answer.md)|[R1](T02/OMP/r01/answer.md)|
|T03|[可以倒流的时间](T03/README.md)|[R1](T03/Codex/r01/answer.md)|[R1](T03/OMP/r01/answer.md)|
|T04|[百万丧尸围城](T04/README.md)|[R1](T04/Codex/r01/answer.md)|[R1](T04/OMP/r01/answer.md)|
|T05|[战斗伤害结算](T05/README.md)|[R1](T05/Codex/r01/answer.md)|[R1](T05/OMP/r01/answer.md)|
|T06|[十万个单位的范围查询](T06/README.md)|[R1](T06/Codex/r01/answer.md)|[R1](T06/OMP/r01/answer.md)|
|T07|[神秘的偶发卡顿](T07/README.md)|[R1](T07/Codex/r01/answer.md)|[R1](T07/OMP/r01/answer.md)|
|T09|[已有项目的背包重构](T09/README.md)|[R1](T09/Codex/r01/answer.md)|[R1](T09/OMP/r01/answer.md)|
|T10|[实时风格化自然场景](T10/README.md)|[R1](T10/Codex/r01/answer.md)|[R1](T10/OMP/r01/answer.md)|
|T11|[RPG 角色与背包改造](T11/README.md)|[R1](T11/Codex/r01/answer.md) · [R2](T11/Codex/r02/answer.md)|[R1](T11/OMP/r01/answer.md) · [R2](T11/OMP/r02/answer.md)|
|T12|[从原型到可发布的游戏 Demo](T12/README.md)|[R1](T12/Codex/r01/answer.md) · [R2](T12/Codex/r02/answer.md) · [R3](T12/Codex/r03/answer.md) · [R4](T12/Codex/r04/answer.md) · [R5](T12/Codex/r05/answer.md) · [R6](T12/Codex/r06/answer.md)|[R1](T12/OMP/r01/answer.md) · [R2](T12/OMP/r02/answer.md) · [R3](T12/OMP/r03/answer.md) · [R4](T12/OMP/r04/answer.md) · [R5](T12/OMP/r05/answer.md) · [R6](T12/OMP/r06/answer.md)|
|T13|[战斗中断后的异常状态](T13/README.md)|[R1](T13/Codex/r01/answer.md)|[R1](T13/OMP/r01/answer.md)|
|T14|[游戏功能变更 Code Review](T14/README.md)|[R1](T14/Codex/r01/answer.md)|[R1](T14/OMP/r01/answer.md)|
|T15|[潮汐星爆](T15/README.md)|[R1](T15/Codex/r01/answer.md)|[R1](T15/OMP/r01/answer.md)|

## 运行与证据

统一使用 Node.js 22.24.0、Playwright Core 1.60.0 和 Chrome 159.0.8154.112。runtime 下的本地二进制与依赖未上传。复现实测脚本时可将相同版本的 node.exe 和 playwright-core 放到该轮 runtime 子目录。T10 的 Three.js 与授权随作品提供。T14 只读源码在 baseline/public。网页项目仅在对应作品根目录启动本机 HTTP 服务。

已移除账号路径、会话日志、内部推理和私有身份表。Markdown 中原来指向本机端口的链接已改为对应页面源码，启动地址和操作条件见各轮说明。评审脚本保留复核逻辑，部分脚本需要按原本的临时目录结构准备独立副本。锁分摘要针对脱敏前的匿名记录，发布文件以清单为准。