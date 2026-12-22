# 如何从证据算分

## 三种结果分开看

1. **工程严格通过率**：派题前依据各题 acceptance.md 和公开约定，在冻结输入的私有验收中固定 P0（交付与启动）、P1（必需行为及原功能回归）、P2（扩展体验）检查。所有工程题必须有 P0 和 P1。只有交付有效且全部适用的 P0、P1 通过才算严格通过；P2 不参与。T11 要保留两版，T12 按各轮当时的要求检查，后续明确允许删减的部分不算回归。
2. **能力分**：独立评委按 rubric.md 打分。工程严格失败的实例仍能展示已有分项表现，但不得标为通过。能力分沿用原权重，不重复叠加通过率和偏好票。
3. **配对偏好**：对比两方时，对 T01、T02 的方案和 T10～T12、T15 的实际作品另记偏好。每个入选实例一票，不把同一作品的轮次、交换顺序或重复截图当成独立样本。只比同题同条件；作品必须能实际观察，T12 还需实际试玩，T15 双方按同一参考图与播放速度展示。单方评测不计算偏好。

实例 strict 字段取 pass、fail、unverified 或 not_applicable（T01～T04 纯方案题和 T14 只读审查题）。缺少运行条件或未执行的必需检查不能记通过。严格通过率分母固定为计划中的全部工程实例，包括未验证项，同时列出失败与未验证数量。另报各实例检查通过数 / 适用数，注明未执行项。不能用一个工程的众多简单检查稀释另一个工程的失败。无工程题时不计算。T14 按[审查口径](../tasks/T14-code-review/acceptance.md)另列召回率、精确率与严重缺陷漏报数。

揭盲后，从当前参评方角度记录 preference：win、loss、tie；未比较或缺证据为 null。汇报胜、平、负、未评数量与调整胜率 `(胜 + 0.5 × 平) / (胜 + 平 + 负)`。无有效对局时留空。区分人工和 AI 来源，不混成一个样本池。少量配对只报实际票数，不推断稳定排名。

方法参考：[GameASG-Bench 严格成功与分项统计](https://github.com/areal-project/GameASG-Bench/blob/main/scripts/gen_report.py#L211-L245)、[SWE-bench 新问题与回归检查](https://github.com/SWE-bench/SWE-bench/blob/main/swebench/harness/grading.py#L280-L313)、[WorldBuild 同题匿名试玩](https://github.com/sebnado/worldbuild-bench#automated-gates-arent-enough)、[FastChat 交换顺序](https://github.com/lm-sys/FastChat/blob/main/fastchat/llm_judge/common.py#L307-L325)和[平局计分](https://github.com/lm-sys/FastChat/blob/main/fastchat/llm_judge/show_result.py)。本题库采用以上规则，不沿用外部榜单分数。

## 实例与母题

每个分项打0～5 分：0 缺失或错误，1 仅有设想，2 主要路径不完整，3 满足主要需求，4 边界可靠，5 对困难场景也有充分证据。每项写出具体依据。按对应 rubric.md 的分项比例折算为百分制，不因功能失败删除该项。缺证据且无法判断的项目保留 `null`，不自动补满分或零分。

T11 每轮单独评分，取两轮平均；第二轮按指定风格评判。T12 根据六轮证据给一个分数，不能只看最后的截图。母题得分为 `Σ(分项分数 × 分项占比) / 5`，占比用 rubric.md 中的百分数整数部分。每组独立计算 `Σ(母题得分 × 权重) / Σ(计划队列权重)`。权重为相对值，Full 分母 114、Lite 分母 60、Quick 分母 27，满分均为 100；不能按已完成题目的权重缩小分母。不同队列和不同版本的总分不混排。

使用 [config.json](../benchmark/config.json) 的母题权重。Custom 只报实例分和已完整覆盖的母题分，总分为 null。计算中保留原精度，只在展示时四舍五入到两位小数。有 null 的必要分项不重新分配权重，该实例、依赖它的母题和总分留空。明确失败可按事实计分，无法判断才填 null。

## 能力与覆盖率

[capabilities.json](capabilities.json) 列出各能力对应的母题。每项取映射与本次队列的交集，按这些母题在 config.json 中的权重求加权平均。交集为空或任一入选母题缺分则填 null。报告列出实际参与计算的题号，只比较覆盖相同题号的能力项。能力项可以重叠，仅用于观察，不再合成总分。

覆盖率 = 已有分数的实例数 / 计划实例数。交付次数按实际收到的各轮答卷算，评分覆盖与完成交付分开。人工介入、费用、耗时、返工时间和 Token 不计入质量分。

## 结果字段

按[结果格式](../reports/schema.json)保存。instances 包含全部计划实例，按队列顺序写入。每个实例的 rounds 列实际开始的轮次，submission 与 evidence 使用相对本次运行目录的路径。reviews 中 T11 分别用 r01、r02，其他实例用 all；criteria 以 rubric.md 的分项原名为键，points 为 0～5 的整数或 null，basis 写出证据或缺口。尚无评审时 reviews 为空。metrics 记录整个实例的开销，未知填 null，金额同时记录币种。

inputSet 填冻结输入集标识，taskScores 按母题 ID 写入本次入选题目，capabilities 按映射名称写入所有能力。实例和汇总的 gaps 列出具体缺项、失败或阻塞原因和已尝试的操作，没有缺口时为空数组。
