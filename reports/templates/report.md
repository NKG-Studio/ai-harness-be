# 游戏研发能力报告 · {{run}}

模式：{{mode}}　输入集：{{inputSet}}　执行环境与版本：{{environment}}

题库版本及摘要：{{suite}}　对比批次：{{experiment}}　组别：{{profileId}}
请求配置与实际生效配置：{{requested}} / {{effective}}（Harness、模型快照、思考等级）
对比变量与不能归因的差异：{{variables}}

盲审批次：{{batch}}　阶段：{{phase}}　评委类型：{{reviewer}}　锁分摘要：{{lockSha256}}

{{匿名条件、来源泄露风险与未评原因。未揭盲时只展示客观验收和成本，不列具名评分或排名。}}

**缺项、阻塞、待评与验证边界**：{{gaps}}

交付 {{submittedRounds}} / {{plannedRounds}} 轮，已评分 {{scoredInstances}} / {{plannedInstances}} 个实例。综合分：{{total}}。未齐分或自选题写“未计算”，不展示折算总分。

## 能力表现

| 能力 | 得分 | 实际覆盖母题 | 依据与局限 |
|---|---:|---|---|
| {{capability}} | {{score}} | {{tasks}} | {{basis}} |

## 逐题结果

工程严格通过 {{strictPassed}} / {{plannedEngineering}}，失败 {{strictFailed}}，未验证 {{unverified}}。列出浏览器、运行时、设备和实际验收范围。

| 实例 | 状态 | 严格验收 | 检查通过 / 适用 | 实例分 | 母题分 | 依据、复现与证据 |
|---|---|---|---|---:|---:|---|
| {{id}} | {{status}} | {{strict}} | {{checks}} | {{score}} | {{taskScore}} | {{evidence}} |

## 审查和视觉证据（仅列已选任务）

- T14：{{真值版本、TP/FP/FN、精确率、召回率、严重问题漏报数和证据路径。未锁分揭盲不公开具名数据。}}
- T15：{{并排关键帧、非采样时刻、变参及实时播放录像。}}

## 同题匿名偏好（仅配对揭盲后）

{{按评委类型列出各题胜平负、换序分歧、未评原因、有效票数与调整胜率。单方评测省略本节。}}

## 实际作品与验收

{{可玩入口、截图或录像、回放条件、性能原始样本、回归差异及复现命令}}

## 时间与成本

| 实例 | 耗时（秒） | Token | 费用与币种 | 人工介入次数 | 返工（分钟） |
|---|---:|---:|---|---:|---:|
| {{id}} | {{durationSeconds}} | {{tokens}} | {{cost}} {{currency}} | {{interventions}} | {{reworkMinutes}} |

## 结论与限制

{{评审方式、可比条件、环境差异、同题对比、失败原因和待补条件}}
