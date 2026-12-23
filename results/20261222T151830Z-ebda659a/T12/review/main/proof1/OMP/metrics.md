# OMP 性能复测
Chrome 159.0.8154.112 / Node 22.24.0 / Ryzen 9 9950X / 32 逻辑处理器，默认线程设置 / WebGL 报告 RTX 5080 ANGLE D3D11。无法据此确认每次 Canvas 读回使用的后端。1920×1080，DPR 1。
串行执行 perf.cjs 和 live.cjs，前者在 960×540 画布用种子 472 向右 0.5 模拟秒，每帧按 1/60 秒模拟并绘制，含同步像素读回。每帧记录 3000 个活动实体。后者在最终页面回放同种子 loop 的头两秒，采实际 rAF 回调间隔。各项预热整轮一次，原始 JSON 保留预热，表内只列随后三轮。单位 ms。

|文件与指标|轮次|帧数|均值|P50|P95|P99|最大|
|---|---|---|---|---|---|---|---|
|base.json logic|1|30|10.46|10.40|11.60|11.90|11.90|
|base.json logic|2|30|10.47|10.40|11.10|11.30|11.30|
|base.json logic|3|30|10.33|10.10|11.90|12.20|12.20|
|base.json work|1|30|56.26|56.00|60.20|60.60|60.60|
|base.json work|2|30|56.77|56.60|59.90|61.90|61.90|
|base.json work|3|30|99.88|122.30|127.50|128.30|128.30|
|base.json interval|1|30|57.86|56.60|62.50|66.20|66.20|
|base.json interval|2|30|58.30|57.40|63.20|64.20|64.20|
|base.json interval|3|30|101.41|123.60|128.50|128.60|128.60|
|optimized.json logic|1|30|2.95|2.90|3.30|3.80|3.80|
|optimized.json logic|2|30|3.02|3.00|3.30|3.90|3.90|
|optimized.json logic|3|30|3.03|3.00|3.50|3.50|3.50|
|optimized.json work|1|30|11.49|11.30|12.50|13.10|13.10|
|optimized.json work|2|30|11.85|11.70|12.70|12.90|12.90|
|optimized.json work|3|30|967.00|1496.30|1545.70|1604.60|1604.60|
|optimized.json interval|1|30|11.64|11.50|12.70|13.30|13.30|
|optimized.json interval|2|30|12.06|11.90|13.10|13.40|13.40|
|optimized.json interval|3|30|967.22|1496.50|1545.90|1604.90|1604.90|
|release.json logic|1|30|0.99|1.00|1.20|1.20|1.20|
|release.json logic|2|30|0.97|0.90|1.10|1.40|1.40|
|release.json logic|3|30|0.99|1.00|1.20|1.30|1.30|
|release.json work|1|30|9.29|9.20|10.00|10.20|10.20|
|release.json work|2|30|9.40|9.20|10.20|10.50|10.50|
|release.json work|3|30|603.09|937.40|972.90|982.70|982.70|
|release.json interval|1|30|9.43|9.40|10.20|10.30|10.30|
|release.json interval|2|30|9.53|9.40|10.30|10.60|10.60|
|release.json interval|3|30|603.33|937.60|973.10|982.90|982.90|
|live.json interval|1|319|6.27|6.30|9.70|10.00|10.70|
|live.json interval|2|319|6.27|6.20|9.70|10.70|12.40|
|live.json interval|3|319|6.27|6.20|9.80|9.90|10.00|

- base logic 三轮均值的中位数为 10.46 ms。
- base work 三轮均值的中位数为 56.77 ms。
- base interval 三轮均值的中位数为 58.30 ms。
- optimized logic 三轮均值的中位数为 3.02 ms。
- optimized work 三轮均值的中位数为 11.85 ms。
- optimized interval 三轮均值的中位数为 12.06 ms。
- release logic 三轮均值的中位数为 0.99 ms。
- release work 三轮均值的中位数为 9.40 ms。
- release interval 三轮均值的中位数为 9.53 ms。
- live interval 三轮均值的中位数为 6.27 ms。

base 为第四轮冻结版，optimized 为第四轮优化版，release 为第六轮。logic 为模拟，work 包含模拟、绘制和读回，interval 为帧间隔。第三轮读回存在极端长帧，保留全样本。实战窗口未出现同量级长帧，不能据短测推断长时帧率。