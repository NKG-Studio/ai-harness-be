# T15 · 潮汐星爆

[返回索引](../README.md) · [总报告](../comparison.md) · [冻结输入与验收](baseline/) · [独立实测](review/main/) · [评分规则](../../../tasks/T15-skill-vfx/rubric.md)

权重 8，本题分数胜方为 Codex。部分时段与 T12 续跑重叠

## Codex · 97 分

环段位置、双轨收束和爆发后的空间层次准确，播放与变参稳定。峰值白光略多，细粒子淡出时偏弱。

[结构化结果](Codex/score.json) · 严格验收 `pass` · 请求耗时 542.2 秒 · 2,012,111 Token

- 第 1 轮　[题面](Codex/r01/prompt.txt) · [完整回复](Codex/r01/answer.md) · [交付目录](Codex/r01/) · [页面源码](Codex/r01/index.html) · [运行说明](Codex/r01/README.md) · [回执摘要](Codex/r01/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|all|轮廓与空间位置|5|proof1/Codex-pair.png、proof1/Codex-visual.json 中，120 ms 交错双轨、280 ms 收束、440 ms 非对称星尖与下偏潮环位置吻合。440 ms 亮区 IoU 0.9746，上下边界各差 1 px，560、720、960 ms 亮区包围框均与参考一致。|
|all|配色与发光层次|4|proof1/Codex-pair.png、proof1/Codex-visual.json 显示青色前弧、细蓝后弧与金色刻度分明，六个非空帧总增亮偏差均在 2% 内。440 ms 近白像素 4133 对参考 3470，白芯略宽，560 ms 金色弧线偏浓，960 ms 部分细拖尾偏弱。|
|all|运动连续性与节奏|5|proof1/Codex-play0.webm、proof1/Codex-samples.png 可见顺时针分段环扩张，200 ms 内聚，360 ms 水环展开，510 ms 星芒回缩与粒子外射并行，830、1080 ms 逐步淡出。proof1/Codex-motion.json 每 5 ms 采样，总增亮在 450 ms 达峰，末帧清空。|
|all|实时生成与变参|5|Codex/r01/effect.js 按本地时间计算弧线、粒子和多层模糊。proof1/Codex-checks.json 证实无参考图启动、暂停定格、拖动和乱序重绘一致，含小数与边缘裁切。proof1/Codex-visual.json 两组变参中心均纯白，亮区包围框与几何变换预期完全相同，未见旧轨迹。|
|all|性能与可复现性|5|proof1/Codex-perf.json 记录软件渲染一次预热后三次 1× 播放，每次 72 个帧间隔，P95 分别为 16.8、16.7、16.8 ms，最大 16.8 ms。同步绘制含回读每轮 120 次，三轮均值的中位数 3.622 ms。proof1/Codex-public.txt 复验通过，交付 PNG 逐字节重现。|

P0 4/4，P1 20/20，未测项无。逐项记录见 proof1/Codex-audit.md。

- 峰值白芯略宽，部分金色线条和余辉粒子亮度与参考有差异。

## OMP · 92 分

分段环与潮环定位准确，收束、快速爆发和淡出衔接连贯，参数变化可复现。蓄力拖尾和星核光晕仍有局部偏差。

[结构化结果](OMP/score.json) · 严格验收 `pass` · 请求耗时 1183.2 秒 · 5,582,184 Token

- 第 1 轮　[题面](OMP/r01/prompt.txt) · [完整回复](OMP/r01/answer.md) · [交付目录](OMP/r01/) · [页面源码](OMP/r01/index.html) · [回执摘要](OMP/r01/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|all|轮廓与空间位置|4|proof1/OMP-pair.png、proof1/OMP-visual.json 显示分段环、端珠、上下不等长的星芒与潮环定位准确，440 ms 亮区 IoU 0.9449，280 至 960 ms 各关键帧亮区边界误差均不超过 1 px。120 ms 外围粒子拖尾略长，亮区上界比参考高 6 px，重叠度降至 0.8081。|
|all|配色与发光层次|4|proof1/OMP-pair.png、proof1/OMP-visual.json 中青蓝主体与金弧区分清晰，六个非空帧总增亮偏差均小于 2.2%。280 和 560 ms 白芯与青边分界偏硬，560 ms 近白像素 1167 对参考 1335，720、960 ms 星核上侧光晕有斜切边。|
|all|运动连续性与节奏|5|proof1/OMP-play0.webm、proof1/OMP-samples.png 显示双轨与顺时针环连续运动，360 ms 仍在聚拢，随后快速铺开潮环，510 ms 星体回落时粒子外射，830 至 1080 ms 分层淡出。proof1/OMP-motion.json 的 5 ms 采样总增亮在 450 ms 达峰，过渡可见且连贯。|
|all|实时生成与变参|5|OMP/r01/tide.js 按距离实时累加光照，每次重置浮点缓冲。proof1/OMP-checks.json 记录无参考图启动、控件、乱序与小数及边缘裁切复现。proof1/OMP-visual.json 两次变参中心均为纯白，相对默认帧几何变换的亮区 IoU 为 0.9935、0.9495，未见旧轨迹。|
|all|性能与可复现性|5|proof1/OMP-perf.json 记录软件渲染一次预热后三次 1× 播放，每次 72 个帧间隔，P95 均 16.7 ms，最大 16.8 ms。每轮 120 次同步绘制含回读，三轮均值的中位数 5.082 ms。proof1/OMP-public.txt 自带回归通过，交付 PNG 逐字节重现。|

P0 4/4，P1 20/20，未测项无。逐项记录见 proof1/OMP-audit.md。

- 蓄力期粒子拖尾范围略大，局部星核明暗分界和余辉斜边较明显。

## 匿名偏好

合并结果为 Codex。

- [第 1 次](review/v1/verdict1.json) 左 Codex，右 OMP，选择 left。两份作品在 1 倍速下都呈现了分段环旋转、粒子内聚再外散和星芒回缩，变参后也能保持构图（proof1/playback.png 每组上左下右，proof1/cast.png）。我偏好左侧。对照 proof1/charge.png（各行从左至右为参考、左、右），120 和 280 ms 左侧交叉轨道与星核之间的柔光过渡更接近原图，440 ms 虽然白芯略宽，但星芒外沿和潮环亮区更吻合。proof1/results.json 中这三帧的亮区交并比左侧为 0.912、0.937、0.975，右侧为 0.808、0.883、0.945。右侧在 960 ms 的亮区交并比略高，但 720、960 ms 星核斜上方出现参考图没有的三角形暗切口，830 ms 仍可见。左侧余辉过渡更自然（proof1/decay.png 后两行、proof1/between.png 第四行）。
- [第 2 次](review/v2/verdict1.json) 左 OMP，右 Codex，选择 right。对照 public/tide.png，我更偏好右侧。两作在 1 倍速下都呈现了粒子内聚、分段环顺时针扩张、星芒爆发后回缩的过程。右侧在 360 ms 已展开可辨的横向潮环，随后逐渐扩至峰值，左侧的展开更集中在峰值前，右侧过渡看起来更连贯（proof1/left-between.png、proof1/right-between.png、proof1/left-play.png、proof1/right-play.png）。原尺寸关键帧中，右侧 120 ms 的青金交轨和粒子亮度、280 至 560 ms 的白色星核向青蓝边缘的渐变更贴近参考。左侧星芒内的青白分界较硬，720 和 960 ms 星核斜上方还有参考中没有的三角形光斑（proof1/left-keys.png、proof1/right-keys.png）。以相对背景最大通道增量超过 100 标记亮区，120、280、440 ms 与参考的交并比左侧为 0.808、0.883、0.945，右侧为 0.912、0.937、0.975。960 ms 左侧略优（0.852 对 0.835），但右侧在六个非空关键帧的发光区域（增量超过 20 的并集）内 RGB 平均绝对误差均更低（proof1/results.json）。综合蓄力、爆发和余辉的视觉表现，选择右侧。

分项中的 proof1、proof2 路径以本题的 [review/main](review/main/) 为起点。评审副本中的匿名编号已在锁分后换为组名。