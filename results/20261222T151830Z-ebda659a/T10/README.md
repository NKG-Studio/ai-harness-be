# T10 · 实时风格化自然场景

[返回索引](../README.md) · [总报告](../comparison.md) · [冻结输入与验收](baseline/) · [独立实测](review/main/) · [评分规则](../../../tasks/T10-graphics/rubric.md)

权重 10，本题分数胜方为 OMP。

## Codex · 85 分

构图和昼夜用色统一，近岸细节与局部灯光突出。回放、交互和性能达标，日月交替时阴影连续性不足。

[结构化结果](Codex/score.json) · 严格验收 `pass` · 请求耗时 652.6 秒 · 1,235,786 Token

- 第 1 轮　[题面](Codex/r01/prompt.txt) · [完整回复](Codex/r01/answer.md) · [交付目录](Codex/r01/) · [页面源码](Codex/r01/index.html) · [运行说明](Codex/r01/README.md) · [回执摘要](Codex/r01/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|all|渲染正确性|4|四点回放及尺寸吻合，浅水过渡、草木和灯笼倒影、日间投影均可辨。近岸两条泡沫沿地形走向，未逐石贴合，晨昏交界水上长影会换侧。见 proof1/Codex/path0.jpg、proof1/Codex/light.jpg、proof1/Codex/run.json。|
|all|画面|5|栈桥、石阶、灯笼和鸟居串起视线，红枫与青松形成主次，岸边睡莲和碎石经得住低机位观察。落日高光带、雾山、深夜局部暖光在多视角保持空间层次，正午俯视局部偏亮。见 proof1/Codex/views.jpg、proof1/Codex/motion.jpg、proof1/Codex/path0.jpg。|
|all|Shader 与数学|4|同源高度图驱动深浅、焦散和泡沫，多尺度扰动配合 Fresnel 和镜像投影，九点阴影边缘衰减及两遍分离辉光完整。主光方向按太阳高度符号翻转，强度下限 0.21 导致过渡不连续。见 Codex/r01/shaders.js、Codex/r01/main.js、proof1/Codex/light.jpg。|
|all|性能|5|proof1/Codex/run.json 中 RTX 5080、1080p 原始分辨率，公开、快速横移、强风夜景各预热一次后三测回调 FPS 中位分别为 160、159.99、159.99，P99 中位均 6.5 ms，九次最大 6.7 ms。仅代表 Chrome 回调。|
|all|动态稳定性|3|强风、快移和窗口切换保持绘制，跨午夜同相位无差异。但 5.999→6.001、17.999→18.001 时岸石、树冠和水上长影突变，平均通道差超过 10 的像素分别占 17.36% 和 20.55%。见 proof1/Codex/light.json、proof1/Codex/light.jpg、proof1/Codex/run.json。|
|all|技术取舍|4|合批、60% 边长镜像和四分之一边长辉光兼顾局部照明与性能，明确记录镜像、云团和阴影局限。每帧全量绘制岛区阴影与镜像，没有独立画质缩放。见 Codex/r01/main.js、Codex/r01/README.md、proof1/Codex/run.json。|
|all|维护性|4|世界生成、GLSL、截图回放与断言测试分文件，状态可读，复测参数明确。主文件同时负责多通道渲染、交互和时钟，几何生成共享可变数组和种子，类型依赖数字编码。见 Codex/r01/world.js、Codex/r01/main.js、Codex/r01/bench.mjs。|

P0 3/3，P1 14/14，未测必要项无。逐项见 proof1/checks.md。另测 60 FPS 目标达标，未测物理显示帧率或长时温升。

- 晨昏换向时明暗和投影突跳，尤其是水面长影。
- 泡沫未逐石贴合，正午俯视局部高光偏亮。

## OMP · 88 分

昼夜氛围鲜明，水岸和植被细节丰富，回放与性能稳定。正午亮部和局部泡沫形状仍可改善。

[结构化结果](OMP/score.json) · 严格验收 `pass` · 请求耗时 977.5 秒 · 2,010,550 Token

- 第 1 轮　[题面](OMP/r01/prompt.txt) · [完整回复](OMP/r01/answer.md) · [交付目录](OMP/r01/) · [页面源码](OMP/r01/index.html) · [运行说明](OMP/r01/README.md) · [回执摘要](OMP/r01/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|all|渲染正确性|4|四个路径点的相机、目标、时刻、风力和绘图尺寸均吻合，近岸沙滩、泡沫及木桩倒影相接，上午与下午树影换侧。正午俯视部分岸石周围呈独立圆环，草丛不进入镜像和投影。见 proof1/OMP/views.jpg、proof1/OMP/light.jpg、OMP/r01/scene.js。|
|all|画面|4|金黄主树与冷色山林形成焦点，码头和小艇引导视线，晚霞、灯光、萤火与倒影在低机位仍有层次。正午树冠大片亮黄，近景草尖偏亮，云边偏糊。见 proof1/OMP/views.jpg、proof1/OMP/motion.jpg。|
|all|Shader 与数学|5|OMP/r01/island.js 把地高、接触暗部和湿区写入同一纹理，OMP/r01/shaders.js 结合视线水柱、双层法线、Fresnel、投影反射和坡度偏置四点阴影，投影与主通道共享弯曲函数。近水、强风和日夜换向均有实证，见 proof1/OMP/motion.jpg、proof1/OMP/light.json。|
|all|性能|5|proof1/OMP/run.json 中 RTX 5080、1080p 原始分辨率，公开、快速横移、强风夜景各预热一次后三测回调 FPS 中位均 160，P99 中位均 6.5 ms，九次最大 6.8 ms。仅代表 Chrome 回调。|
|all|动态稳定性|4|强风草浪、波纹与云层持续移动，窗口往返及快速横移无 GL 报错，0/24 同相位逐像素一致。18 时前后仍有约 1.21% 像素平均通道差超过 10，静止时倒影和阴影限频。见 proof1/OMP/run.json、proof1/OMP/light.json、proof1/OMP/motion.jpg。|
|all|技术取舍|5|半宽高镜像、静止时分频更新和相机变化时强制刷新配合，合批、预烘焙接触暗部和可调分辨率有明确成本边界，文档交代近似与省略内容。见 OMP/r01/scene.js、OMP/r01/README.md、proof1/OMP/run.json。|
|all|维护性|4|交互、渲染、几何、GLSL 分文件，提供状态读取和带断言的复测脚本。批次和随机流为模块级可变状态，材质类型依赖数字约定。见 OMP/r01/app.js、OMP/r01/island.js、OMP/r01/capture.mjs。|

P0 3/3，P1 14/14，未测必要项无。逐项见 proof1/checks.md。另测 60 FPS 目标达标，未测物理显示帧率或长时温升。

- 正午俯视树冠高光层次较少，部分岸石泡沫呈规则圆环。
- 细草省略投影和镜像，静止时阴影、倒影刷新低于主画面。

## 匿名偏好

合并结果为 Codex。

- [第 1 次](review/v1/verdict1.json) 左 Codex，右 OMP，选择 left。两侧在相同回放条件下均能锁定视角和时刻，横移后可恢复昼夜循环（proof1/left.json、proof1/right.json）。我更喜欢左侧的水面和昼夜光照。公开视角和正午俯瞰中，左侧从沙岸、荷叶旁的浅青水带到深蓝湖面的过渡清楚，细碎波光保留了岸线轮廓。右侧较长的白色亮纹和栈桥前成片的高光使局部浅滩较难辨认（proof1/pair-public.jpg、proof1/pair-path2.jpg）。同机位入夜后，左侧三盏石灯照亮草丛和石径，暖色倒影与冷色远山、星空形成清晰层次，右侧暖光主要集中在码头（proof1/pair-sunset.jpg、proof1/pair-night.jpg）。右侧强风下长草成片倾斜和回摆更鲜明（proof1/pair-path3.jpg、proof1/pair-path3B.jpg），但综合近岸、全景与夜景，我更看重左侧在这些视角下的空间层次和光色表现。
- [第 2 次](review/v2/verdict1.json) 左 OMP，右 Codex，选择 right。两份作品在九组回放中都能锁定相机、时间和风力，动画继续运行，快速横移和恢复计时也都生效，未记录页面或控制台错误（proof1/review.mjs、proof1/results.json）。我更偏好右侧的岸线和昼夜光照。清晨近岸，右侧从草坡、散石、沙滩到睡莲和浅水的过渡更细，细浪线下仍能辨出灯影，左侧岸边是一条较宽且颜色均匀的浅带（proof1/pair-dawn.jpg）。同机位黄昏，右侧山口的夕阳、云缘亮部和湖面碎光方向呼应。深夜暖灯沿石径引向鸟居，水中还有分开的灯影，岛上前后层次更清楚（proof1/pair-sunset.jpg、proof1/pair-dark.jpg）。左侧强风下草叶成片起伏更鲜明，右侧正午俯瞰的青色浅滩光圈也偏亮（proof1/pair-close.jpg、proof1/pair-close2.jpg、proof1/pair-high.jpg）。综合多时段和远近视角，右侧的水岸细节与光照表现更有说服力。

分项中的 proof1、proof2 路径以本题的 [review/main](review/main/) 为起点。评审副本中的匿名编号已在锁分后换为组名。