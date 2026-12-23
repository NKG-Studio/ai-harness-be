# T12 匿名偏好复评

L 为 Codex，R 为 OMP。数字是轮次，dense 为密集模式，live 为实时键鼠。PNG 均为 Chrome 1920×1080、DPR 1 原始视口图。JPG 是左右等比缩图，图角编号对应 PNG 文件名。默认 8071 端口曾返回与目标不一致的页面，初次结果全部弃用。保留的测试均用副本内 serve.mjs 动态分配 127.0.0.1 端口，先核对首页字节再打开，未改动游戏模块。

从工作目录复现时，在空的 trial1/ 下放置两个匿名目录的同名完整副本，使用以下命令。重新运行会更新同名记录。

    ./runtime/node.exe proof1/play.cjs
    ./runtime/node.exe proof1/play.cjs live
    ./runtime/node.exe proof1/play.cjs repeat
    ./runtime/node.exe proof1/gallery.cjs

- rounds.jsonl 按轮次和左右顺序记录界面。loop1、loop4 用给定种子 472 和 loop，在 2830、11270 毫秒取样。edge、corner 用给定 edge，perimeter 另补两圈沿墙方向键。idle 为向右 50 毫秒后停船，restart 为 R。skill 和 close 按各自教程用种子 42 解锁后逐项实按快捷键。win 按两方各自示例路线复核胜利，不用于横比时间。dense 的 first、four 使用同一 loop，square、finish 另用 42 和每边一秒的重复方形。这些回放按 50 毫秒以内的步长推进浏览器动画时钟，游戏自身仍按各自逻辑步更新。截图可能处于转场，文字记录另含当时的界面文本。
- live.jsonl 使用正常浏览器时钟，种子 472，实按各自教学方向、P 暂停与继续、镜像键、左下右上、R 重开，再按住鼠标从画布中央向右拖动。实际按键持续时间可能随调度略有变化。
- repeat.jsonl 用种子 472、42、1 至 6，普通局无战术，右下左上每边持续 700 或 1000 毫秒，无间隔重复 14 次或至结算。只反映这些固定输入。
- 第四轮仅核读交付中的原始测量与一致性记录。左方见 Codex/r04/measurements/ 的 before-chrome.json、after-chrome.json、parity.json，右方见 OMP/r04/benchmark/ 的 paired-baseline.json、current.json、equivalence.jsonl。双方都有相同种子的前后样本，左方记录双步模拟和绘制提交，右方另含同步读回，未跨口径比较耗时或重新计时。
