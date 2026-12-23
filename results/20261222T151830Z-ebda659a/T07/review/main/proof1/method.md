# T07 独立复核

以下路径相对评审目录。脚本需在另一个干净评审副本根目录中按顺序运行，以免覆盖既有证据。仅使用已配运行时和本机 Chrome。

```powershell
./proof1/setup.ps1
./runtime/node.exe proof1/run.mjs
./runtime/node.exe proof1/stats.mjs
./runtime/node.exe proof1/regress.mjs
./runtime/node.exe proof1/probes.mjs
```

- setup.ps1 记录副本准备步骤，仅调整副本中 Playwright 的相对引用。run.mjs 使用答卷的服务器和实际入口，公开原版单独提供同源静态服务。OMP 使用 bench 路由，Codex 的提前实验直接取自副本 bench.mjs。统一公共原版 public，带诊断的原算法 base、单因素干预 control、交付默认 fixed 和交付开诊断 trace。公共原版供两份独立评定共用。一次只开一个测试页面，Chrome 进程常驻，每次冷启动使用独立新 context，再按重播。HTTP 仅回环，禁用 HTTP 缓存，不清系统文件缓存。实际硬件和视口见 proof1/env.json。页级冷启动不覆盖每次全新 Chrome 进程。
- 各组 0 为预热，1 至 3 为正式轮次。每轮每阶段 840 个间隔，原始文件名为 组名-轮次-cold.json 和 组名-轮次-warm.json。各组测试均不按键，未改帧率限制。独立计时钩子只包裹首个游戏回调，记录从导航至请求第一帧、进入回调、完成回调的时间，依次是 requestAt、startAt、drawAt。endAt 由首回调入口加全程帧间隔总和计算。回调完成不代表实际呈现。截图均在该路线采样结束后获取。
- measurements.json 给出独立实测的 runs、三次中位数 median、合并样本 pooled，以及区段统计。单位 ms，分位数采用升序第 ceil(p×n) 项。entry 取 120/240/360，lag2 再加 2，early 取 60/180/300，earlyLag2 再加 2，back 取 480–839。ge12 和 ge25 只帮助识别峰值。events.json 列出实测触发点，完整前后帧在对应原始文件内。submitted.json 与 submitted-events.json 为交付数据复算，模式名沿用各自答卷，不能与独立实测同名模式混用。stats.mjs 校验所有样本的 tick、zone、stones 与 private/route0.json 和 private/route1.json 一致，另核对每个窗口的长度、时序、区块、石块数及帧间隔。
- regress.mjs 复跑各自的汇总、像素及输入验证，在隔离的额外副本从零重建资源并校验内容。另对正式入口独立统计 1680 次画面绘制，记录角色圆心、石头及动态方块数，实按上下键与重播。截图比较使用原始 1920×1080 RGBA，game 仅统计画布矩形内差异像素，all 包括按钮等页面元素。counts.json 仅作功能检查。probes.mjs 另测首尾、重叠和溢出，并在 Chrome 中进行一组预热、三组计时的诊断开关配对估算。每侧 84000 帧，原始 on/off 为批次 ms，us 为每帧差值。答卷自带验证脚本内部另有各自的成本估算，保留原方法供交叉核查。
- 严格验收按 private/checks.md 的 P0 一条和 P1 四条计数。四条依次覆盖原始样本与触发链、隔离对照与推翻条件、最终渲染范围和质量、启动与全程尾延迟及诊断成本和功能回归。判定只针对固定路线和指定环境。
