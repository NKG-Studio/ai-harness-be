# T12 试玩记录

L 为 OMP，R 为 Codex，数字对应轮次。图片拼版左列 L，右列 R。modes.jpg 第四行左侧留空，左侧最终版只有两种战术。

从评审目录依次用 ./runtime/node.exe 运行 proof1/review.cjs、proof1/live.cjs、proof1/routes.mjs、proof1/sheets.cjs。前两项逐份启动 work1 内的副本。默认端口已在使用，初次尝试未纳入证据，后续均在副本另建服务器脚本，仅改为 127.0.0.1 动态端口。Chrome 1920×1080，DPR 1。无重新性能计时。

- review.cjs 依次运行六轮，固定浏览器动画时钟，每次最多推进 50 毫秒，键盘操作和回放使用游戏自己的逻辑步长。各轮 JSON 的 t 单位为毫秒，回放重置为零。loop 和 edge 来自 private/replay.json，种子 472。战术另用种子 42 按两边各自的教学走法起手。失败和胜利以界面文字和生命值核对，截图可能截在 CSS 结算动画开始时。early.jpg 依次为第一轮闭环、第二轮角落、第三轮选择、第四轮密集结算、第五轮第二种战术。normal.jpg 与 dense.jpg 展示最终版同输入的过程。
- live.cjs 不接管时钟。种子 472，普通场由 Playwright 操作方向键、暂停、选镜像、继续、鼠标按住拖动、R 重开，密集场正常速度播放相同 loop。t 为计划等待时间，未计入截图与操作开销。live.jpg 依次为暂停、镜像、拖动、密集场胜利。两边都能重开恢复四格。L 的双圈颜色和粉圈外修复提示在拖动中仍能分辨。R 的返航指示见 R6-style2.jpg 和 R6-result2.jpg。
- routes.mjs 直接调用各版游戏逻辑，普通场不选技能，同 10 个种子，按各自逻辑频率执行等时长方向输入。routes.json 的 lap 为整场贴边、corner 为左下角重复圈、square 和 short 为场内方圈。第一轮到第二轮 L 的 corner 平均捕获从 13.3 到 10.7，R 的 lap 平均清除从 17.5 到 1。两者各自的 square 和 short 平均值均保持。仅代表这些路线。
- 第四轮查阅双方原始测量和一致性数据。左侧见 OMP/r04/benchmark/ 的 paired-baseline.json、current.json、equivalence.jsonl，右侧见 Codex/r04/measurements/ 的 before-chrome.json、after-chrome.json、parity.json。双方各自前后都有改善。左侧有同步读回，右侧有双步模拟和集中分布，未横比耗时。
