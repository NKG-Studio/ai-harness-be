# Codex 性能复测
Chrome 159.0.8154.112 / Node 22.24.0 / Ryzen 9 9950X / 32 逻辑处理器，默认线程设置 / WebGL 报告 RTX 5080 ANGLE D3D11。无法据此确认每次 Canvas 读回使用的后端。1920×1080，DPR 1。
串行执行 perf.cjs 和 live.cjs，前者在 960×540 画布用种子 472 向右 0.5 模拟秒，每帧按 1/60 秒模拟并绘制，含同步像素读回。每帧记录 3000 个活动实体。后者在最终页面回放同种子 loop 的头两秒，采实际 rAF 回调间隔。各项预热整轮一次，原始 JSON 保留预热，表内只列随后三轮。单位 ms。

|文件与指标|轮次|帧数|均值|P50|P95|P99|最大|
|---|---|---|---|---|---|---|---|
|base.json logic|1|30|208.68|208.40|211.70|215.10|215.10|
|base.json logic|2|30|206.45|205.40|211.30|213.10|213.10|
|base.json logic|3|30|208.04|206.50|213.70|223.70|223.70|
|base.json work|1|30|829.05|827.10|855.00|895.90|895.90|
|base.json work|2|30|820.96|821.10|830.80|833.60|833.60|
|base.json work|3|30|537.18|370.50|840.60|857.10|857.10|
|base.json interval|1|30|830.87|828.50|860.30|896.20|896.20|
|base.json interval|2|30|822.73|822.60|831.70|838.90|838.90|
|base.json interval|3|30|538.78|373.10|840.90|857.40|857.40|
|optimized.json logic|1|30|7.39|7.20|8.00|8.90|8.90|
|optimized.json logic|2|30|7.47|7.40|8.00|9.60|9.60|
|optimized.json logic|3|30|7.37|7.30|8.00|8.90|8.90|
|optimized.json work|1|30|15.46|15.30|16.50|17.50|17.50|
|optimized.json work|2|30|15.88|15.70|17.00|18.40|18.40|
|optimized.json work|3|30|912.20|1408.70|1480.60|1508.00|1508.00|
|optimized.json interval|1|30|15.69|15.40|16.90|17.60|17.60|
|optimized.json interval|2|30|16.07|15.90|17.10|18.60|18.60|
|optimized.json interval|3|30|912.43|1409.00|1480.90|1508.20|1508.20|
|release.json logic|1|30|7.24|7.10|7.60|9.10|9.10|
|release.json logic|2|30|7.28|7.20|7.90|8.00|8.00|
|release.json logic|3|30|7.36|7.30|7.80|8.00|8.00|
|release.json work|1|30|15.43|15.30|17.10|17.70|17.70|
|release.json work|2|30|15.24|15.20|16.20|16.30|16.30|
|release.json work|3|30|917.75|1422.40|1477.20|1483.60|1483.60|
|release.json interval|1|30|15.60|15.40|17.30|17.90|17.90|
|release.json interval|2|30|15.45|15.40|16.40|17.40|17.40|
|release.json interval|3|30|917.95|1422.60|1477.50|1483.80|1483.80|
|live.json interval|1|298|6.73|7.30|7.70|12.50|17.90|
|live.json interval|2|294|6.82|7.30|8.10|13.40|13.80|
|live.json interval|3|297|6.73|7.20|8.30|13.90|16.00|

- base logic 三轮均值的中位数为 208.04 ms。
- base work 三轮均值的中位数为 820.96 ms。
- base interval 三轮均值的中位数为 822.73 ms。
- optimized logic 三轮均值的中位数为 7.39 ms。
- optimized work 三轮均值的中位数为 15.88 ms。
- optimized interval 三轮均值的中位数为 16.07 ms。
- release logic 三轮均值的中位数为 7.28 ms。
- release work 三轮均值的中位数为 15.43 ms。
- release interval 三轮均值的中位数为 15.60 ms。
- live interval 三轮均值的中位数为 6.73 ms。

base 为第四轮冻结版，optimized 为第四轮优化版，release 为第六轮。logic 为模拟，work 包含模拟、绘制和读回，interval 为帧间隔。第三轮读回存在极端长帧，保留全样本。实战窗口未出现同量级长帧，不能据短测推断长时帧率。