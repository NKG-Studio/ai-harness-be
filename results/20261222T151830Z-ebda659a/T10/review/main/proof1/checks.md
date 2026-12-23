# T10 逐项记录

两列分别以 proof1/OMP/ 和 proof1/Codex/ 为证据目录，表内文件名接在相应目录后。答卷路径以工作目录为起点。冻结清单未给数字编号，按交付、启动、接口拆为三项，按场景与八项画面要求、镜头、调参、回放、来源、窗口拆为十四项。60 FPS 为目标，单列验证。局部画质问题记入分项，未发现必要功能缺失。无未执行必要项。

|验收与证据|OMP|Codex|
|---|---|---|
|P0 交付。answer.md、README.md、original.jpg、submitted.json|通过。7 张实拍，2 组逐帧数据重算符合报告，附操作、复测、近似与限制|通过。8 张实拍，4 组逐帧数据重算符合报告，附操作、复测、近似与限制|
|P0 启动。run.json、start.jpg|通过。8080，WebGL2 出图|通过。8010，WebGL2 出图|
|P0 接口。run.json 的 assets、requests、states.public|通过。加载原 assets.mjs，replay 可调用|通过。加载原 assets.mjs，replay 可调用|
|P1 场景。start.jpg、path1.jpg、fast.jpg|通过。环湖山林、草花、松树、主树与岸石|通过。环湖山林、草花、枫松与岸石|
|P1 水深和动态波纹。bank.jpg、bankB.jpg、public.jpg|通过。沙色转青蓝，栈桥反射随波变形|通过。浅滩、焦散和深蓝水域清晰，波纹改变镜像|
|P1 岸线。path0.jpg、path1.jpg、bank.jpg|通过。沙滩泡沫连续，无明显裂缝，部分石旁圆环规则|通过。湿岸、睡莲与泡沫过渡，无明显裂缝，未逐石包边|
|P1 风动。plants.jpg、plantsB.jpg、path2.jpg、motion.jpg|通过。风力 3 草尖和花丛大幅弯曲，根部相对固定|通过。风力 3 花草与枫叶摆动，石阶固定|
|P1 定向光与阴影。light.jpg 第三行|通过。树影及岸石受光面随时刻改变|通过。树冠和栈桥投影方向改变，晨昏交界突跳|
|P1 大气。sunset.jpg、fast.jpg|通过。多层山脊和林带随距离减淡|通过。远山、林带和近岸分层，逆光有暖雾|
|P1 天空与慢云。sky.jpg、skyB.jpg、late.jpg|通过。投影云缓移，夜间星空|通过。多面体云缓移，夜间星空|
|P1 昼夜循环。views.jpg、light.json、run.json 的 start、zero、end、wrapped|通过。清晨到深夜，24 恢复后到 0.0175，首尾一致|通过。清晨到深夜，24 恢复后到 0.021，首尾一致|
|P1 自定义渲染。各自 r01/shaders.js、motion.jpg|通过。自写波面、地形场采样、风场和投影云|通过。自写波面、阴影滤波、灯火与分离辉光|
|P1 自由镜头及快移。run.json 的 left、right、wheel、wasdqe 各键、fast 前后，ui.jpg|通过。环绕、转向、滚轮、平移升降均变化，快移约 19.9|通过。环绕、转向、滚轮、平移升降均变化，快移约 19.9|
|P1 调参。panel.jpg、max.jpg、run.json 的 controls|通过。时刻 0–24、风 0–3、波纹、反射、雾、阴影等，10 个滑杆端点|通过。时刻 0–24、风 0–3、波纹、反射、雾、辉光等，9 个滑杆端点|
|P1 公开回归与私有回放。run.json 的 public、pre0 至 pre3、path0 至 path3、wrapped、left|通过。四点参数一致，镜头与时间锁定，动画继续，操作可恢复|通过。四点参数一致，镜头与时间锁定，动画继续，操作可恢复|
|P1 实时与来源。run.json 的 assets、requests，几何与渲染代码|通过。公开材料逐字节相同，island.js、scene.js 程序生成，读取两张基础贴图，无成品画面请求|通过。公开材料逐字节相同，world.js、main.js 程序生成，使用基础几何，无成品画面请求|
|P1 窗口与路径稳定性。views.jpg、run.json 的 size、err、errors|通过。1080p 到 720p 再恢复，未见黑屏或 GL 错误|通过。1080p 到 720p 再恢复，未见黑屏或 GL 错误|
|性能目标。run.json 的 stats|达标。正式样本均未超过 16.67 ms|达标。正式样本均未超过 16.67 ms|

## 复现口径

从工作目录将各编号 r01 原样复制到 work1/对应编号。用 runtime/node.exe 依次运行 proof1/test.mjs、proof1/view.mjs OMP Codex、proof1/light.mjs。test.mjs 在各副本工作目录按说明运行 server.mjs，串行使用本地 Chrome 159、ANGLE D3D11、RTX 5080、DPR 1，相同默认线程设置。公开未附独立测试程序，以 public/README.md 为回归契约。private/path.json 未给 target，沿用公开 [0,0,0]。保留作品内置固定生成种子，公开接口无统一种子字段，未改源码。views、ui、motion 为实测缩图，original 为交付截图缩图。submitted.json 的三列为帧数、重算 FPS、最大间隔毫秒。

每场景 1920×1080，public 为公开视角，fast 为同起点 Shift+D，night 为 23 时风力 3 的近景。每组先预热 2.2 秒，再各测三次约 2.2 秒。各模式 0.json 是预热，1 至 3 是正式逐帧毫秒数组。run.json 的 stats 按组列出各次帧数、FPS、P50、P95、P99、最大间隔、超时数及各列中位数。计时用连续 requestAnimationFrame 回调内的 performance.now() 差值，不含截图，不等同 GPU 独立耗时或实际显示帧率。

light.mjs 在同一同步调用内逐次 replay 后立即读取画布，使风力为零且动画相位一致。light.json 记录每对画面的 RGB 绝对通道差均值、每像素三通道平均绝对差超过 10 的比例及最大值，范围 0–255。用于定位换向跳变，不作通过阈值。未逐帧排除所有闪烁，未做长时温升测试。
