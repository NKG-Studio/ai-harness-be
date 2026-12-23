# 游戏研发 AI 评测 · Game Dev Benchmark v3

在 Orca 里发起一次实验，把**同一套题**分别交给两组配置。每组独立指定 Harness、模型和思考等级。两组可以都用 Codex，或都用 OMP。题面不包含参评配置，新模型发布时不必改题。

## Codex 与 OMP 对比 · Full v3（2026-12-23）

**加权总分接近：Codex 93.05，OMP 93.39（满分 100）。** 两组各完成 14 题、20 轮，9 个工程均通过严格验收。另有 6 题做了匿名作品偏好评审：Codex 赢 3 题，OMP 赢 1 题，2 题打平。

![九项能力得分与分差：Codex 在性能优化和审美上领先，OMP 在推理和多轮工程上领先，故障定位与代码审查持平。](reports/full-v3-20261223.svg)

两组均请求 GPT-6.3 Astra（high），但服务路由不同，每题每组只有一个有效样本。本次结果不足以判定哪套配置稳定领先。

[完整对比报告](results/20261222T151830Z-ebda659a/comparison.md) · [逐题作品与验收证据](results/20261222T151830Z-ebda659a/README.md) · [评分明细 CSV](results/20261222T151830Z-ebda659a/details.csv)

## 直接发给 Orca 总控

> 按 README 跑 Full，A 用 Codex，B 用 OMP。两组使用相同的 GPT 模型和思考等级。准备一次输入，逐题分发，收齐后交给独立评委盲评，锁分后给我能力对比报告。

新模型发布时，替换下面的模型 ID 即可。无需修改配置文件，指令只覆盖本批次。

> 按 README 跑 Quick。A 和 B 都用 OMP，A 用 `<旧模型ID>`，B 用 `<新模型ID>`，都用 high。复用同版本的冻结输入，两组都重新跑。

> 按 README 跑 Lite。两组都用 Codex 和 `<同一模型ID>`，A 用 medium，B 用 high，只比较思考等级。

> 只跑 T03。两组都用 OMP，A 用 `<模型甲ID>` 的 high，B 用 `<模型乙ID>` 的 medium，比较这两套组合。

**总控收到执行请求后**读取[调度规范](benchmark/orchestrator.md)和[配置](benchmark/config.json)，用 [Orca 分发流程](benchmark/orca.md)派题，不自己作答或评分。仅讨论、审阅或修改题库时不启动评测。

| 模式 | 每组题数 | 两组合计答题会话 | 两组合计交付轮次 |
|---|---:|---:|---:|
| Full（默认） | 14 | 28 | 40 |
| Quick | 4 | 8 | 8 |
| Lite | 6 | 12 | 24 |
| 自选单题 | 1 | 2 | 依题目而定 |

**新模型先跑 Quick**：T02 判断留存数据与玩法取舍、T03 设计时间倒流、T13 修复战斗时序缺陷、T14 只读审查排行榜变更。四题全部单轮，材料已附，答题只需文本和 Node.js 22，无浏览器或外部依赖。它不测视觉或连续开发，不能替代 Full。

Lite 保留六道综合题，包含 T11 两轮 RPG 界面改造和 T12 六轮游戏开发。Full 还包括 T07 性能排障和 T15 对照[原创关键帧](fixtures/T15/public/tide.png)实现技能特效。每题每组开新会话，多轮题各自保留原会话。不需要安装游戏引擎或创建引擎工程。

## 首次运行和报告

这是给 Orca 内总控 AI 的执行协议，不是独立的自动化程序。先启用 [Orca CLI](https://orca.dev/docs/cli/overview)，确保目标 Agent 可用且已登录。总控按[输入说明](fixtures/README.md)准备并冻结所选材料。Full 和 Lite 部分基线仍需首次制作。

总控只将[公共指令](benchmark/participant.md)、当前轮题面和对应公开输入发给答题者。按[盲评流程](evaluation/blind-review.md)向[独立评委](benchmark/evaluator.md)送审。没有评委时只报客观结果，不能自行补分。

- `runs/<experiment>/comparison.md`：配对结论、严格通过率、匿名偏好和成本。未揭盲前只列进度、客观数据与缺口。
- `runs/<experiment>/<A或B>/report.md` 和 `result.json`：每组的[能力报告](reports/templates/report.md)、[结构化结果](reports/schema.json)和逐题证据。按[评分规则](evaluation/scoring.md)及[九项能力映射](evaluation/capabilities.json)计算。

## 维护题库

[任务目录](tasks/)中，单轮题使用 `task.md`，多轮题从 `round-01.md` 起逐条下发。`acceptance.md`、`rubric.md` 和 `private/` 只用于验收与评审。公开仓库中的私有验收材料并非秘密：必须隔离目录，并限制答题者检索仓库和外部答案。历史对比先核对题库、输入和评分版本，不能直接比较不同版本的总分。
