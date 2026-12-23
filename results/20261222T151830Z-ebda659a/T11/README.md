# T11 · RPG 角色与背包改造

[返回索引](../README.md) · [总报告](../comparison.md) · [冻结输入与验收](baseline/) · [独立实测](review/main/) · [评分规则](../../../tasks/T11-art-direction/rubric.md)

权重 10，本题分数胜方为 Codex。

## Codex · 92.5 分

换装后仍可对照损益，窄屏键盘路径清晰，锁定与限级有明确文字。大窗留白及战斗数字强调仍可改进。；山林插画、纸页层次与墨圈反馈贴合旅行手札。换装前后损益和战报在窄屏可同看。附带对照页的步骤高亮有偏差。

[结构化结果](Codex/score.json) · 严格验收 `pass` · 请求耗时 1086.7 秒 · 2,841,552 Token

- 第 1 轮　[题面](Codex/r01/prompt.txt) · [完整回复](Codex/r01/answer.md) · [交付目录](Codex/r01/) · [页面源码](Codex/r01/index.html) · [运行说明](Codex/r01/README.md) · [回执摘要](Codex/r01/receipt.json)
- 第 2 轮　[题面](Codex/r02/prompt.txt) · [完整回复](Codex/r02/answer.md) · [交付目录](Codex/r02/) · [页面源码](Codex/r02/index.html) · [运行说明](Codex/r02/README.md) · [回执摘要](Codex/r02/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|r01|整体审美与辨识度|4|逆光山巅的鸦首斥候、红围巾和金色鸟徽形成鲜明剪影，九件物品轮廓分明。大窗主体靠上，底部背景有明显横向接缝，损失了整体感。见 proof1/Codex/1280-mouse-bow.png、proof1/Codex/1920.png。|
|r01|风格一致性与美术方向|5|从鸦喙、肩甲到装备图标延续硬边切面与金色高光，菱形分隔、选框和按钮相互呼应。压缩到手机、展开空槽和禁用操作时仍保持相同的材质、图形与状态色。见 proof1/Codex/390-touch-start.png、proof1/Codex/390-touch-off.png、proof1/Codex/1280-mouse-level.png。|
|r01|信息层级与排版|4|三栏把角色、背包、决策分开，粗体新值和独立差值列利于扫读。长剑全名能换行，但九宫格内字号偏小且剑图明显缩小，大窗比较表行距过宽。见 proof1/Codex/1280-mouse-level.png、proof1/Codex/390-touch-start.png、proof1/Codex/1920.png。|
|r01|属性比较与状态可读性|5|长弓明确列出攻击 +6、防御 -2、造成 +12、受到 +2，换装后保留前后值；空槽按零算，锁定长剑同时显示防误丢与可穿戴。猎王之牙标出假设值与所需等级，禁用后仍为 19/15。见 proof1/Codex/390-touch-fight.png、proof1/Codex/390-touch-sword.png、proof1/Codex/1280-mouse-level.png、proof1/Codex/1280-mouse.json。|
|r01|响应式布局与可操作性|5|两尺寸三种输入完整走通。桌面键选后高亮更换按钮，窄屏移到比较标题，确认后聚焦返回背包，可继续出战。展开空槽、清筛和排序后均可继续操作，无横向溢出。见 proof1/Codex/1280-keys-bow.png、proof1/Codex/390-keys.json、proof1/Codex/390-touch-empty.png、proof1/Codex/390-touch-fight.png。|
|r01|动效与战斗反馈|4|出战触发 600 毫秒底栏高亮，结果、当前预计和换装差值能同时对照。换剑后上次 44/13 与预计 38/9 分列。动效主要集中在边框底色，伤害数字本身缺少变化强调。见 proof1/Codex/1280-mouse-fight.png、proof1/Codex/1280-mouse-level.png、proof1/Codex/390-keys.json。|
|r01|功能完整性与性能|5|逻辑摘要与基线相同，公开入口、九件物品、穿脱、筛选排序和重置通过，双端演示可播完。三尺寸各预热一次再测三次，90 帧回放的帧间隔 P95 中位数均为 6.3 ms。见 proof1/Codex/1280-mouse-fight.png、proof1/Codex/meta.json、proof1/Codex/checks.json、proof1/Codex/media.json、proof1/Codex/perf.json。|
|r02|整体审美与辨识度|5|夕阳下背对读者的斥候、远山和飞鸟形成安静而有悬念的场景。罗盘书签、纸边阴影与背包里的排线投影把装备做成图鉴。窄屏缩小插画后仍保留清楚的旅人轮廓。见 proof2/Codex/1920.png、proof2/Codex/1280-mouse-bow.png、proof2/Codex/390-touch-start.png。|
|r02|风格一致性与美术方向|5|同一步长弓对照可见原先分立的深色面板变为连页纸面、虚线图格和胶带固定的比较单。赭色圈线、印记、淡墨差值及战报山影延续同一套笔触，连等级不足和空槽也融入手札。见 proof2/Codex/pair1280-2.png、proof2/Codex/390-touch-sword.png、proof2/Codex/390-touch-level.png。|
|r02|信息层级与排版|4|角色总值、圈选装备、候选底纹和右侧差值构成明确阅读顺序，底栏用明暗区分实战与预览。大窗表格行距略松，手机背包长剑名缩为三行小字，角标较细。见 proof2/Codex/1920.png、proof2/Codex/390-touch-start.png、proof2/Codex/390-touch-bow.png。|
|r02|属性比较与状态可读性|5|换弓前后均保留 +6、-2 和造成 +12、受到 +2。空槽写明零加成，锁定长剑显示可穿戴，猎王之牙标明假设装备和所需等级，禁止后仍为 19/15。锁定吊坠换装后攻防为 19/19。见 proof2/Codex/390-touch-fight.png、proof2/Codex/390-touch-sword.png、proof2/Codex/390-touch-level.png、proof2/Codex/390-touch-pendantOn.png、proof2/Codex/390-touch.json。|
|r02|响应式布局与可操作性|5|六条路径完整。桌面键选直达更换，窄屏选中后同屏容纳对比、操作、实战与预计，换装后焦点落在返回背包。长名及空列表下仍可继续。见 proof2/Codex/1280-keys-bow.png、proof2/Codex/390-keys-bowOn.png、proof2/Codex/390-touch-empty.png、proof2/Codex/390-keys.json。|
|r02|动效与战斗反馈|5|实测选装画圈 320 ms，确认时印记和总属性分别做 330、480 ms 反馈，出战旗标与报告依次收稳。动作轻且指向具体变化，预览、实际 44/13 及改装后预计 38/9 有明确归属，手机可直接核对，两端开启减少动态后均无动画。见 proof2/Codex/390-keys.json、proof2/Codex/390-touch-fight.png、proof2/Codex/390-touch-level.png、proof2/Codex/motion.json。|
|r02|功能完整性与性能|4|游戏与回归通过。90 帧三测的帧间隔 P95 中位数在 1280 和 390 分别为 6.3、6.4 ms。两端各六组图内容配对正确，但对照页选第 3 步时高亮第 4 步，末步没有高亮。仍能按步骤查看全部同操作画面。见 proof2/Codex/meta.json、proof2/Codex/perf.json、proof2/Codex/checks.json、proof2/Codex/pair1280-2.png、proof2/Codex/media.json。|

P0 4/4，P1 16/16，r01 必需项无未测。逐项结果见 proof1/Codex/checks.json。两窗口各测鼠标、纯键盘及 Chrome 模拟触控，非真机。；P0 4/4，P1 16/16。r02 必需项无未测。两窗口各测鼠标、纯键盘及 Chrome 模拟触控，未用实体手机。逐项记录见 proof2/Codex/checks.json。

- 1920×1080 下主体下方背景出现接缝，长剑在背包格中的图文偏小。
- 交付对照页的步骤高亮比实际画面靠后一步，末步无高亮，比较长弓时切换至手机会跳到确认换装。见 proof2/Codex/resize.json。两版配图、说明和游戏本身的操作结果正确。
- 窄屏长剑格的名称和状态角标较小。

## OMP · 91 分

并排比较和等级、锁定提示清楚，连续出战能核对实际损益。手机长名格偏挤，键盘确认路径较长。；装订手札与旅人插画统一，限制说明和连续战报便于核对。大窗右栏偏疏，窄屏浮层及键盘切换仍可改进。

[结构化结果](OMP/score.json) · 严格验收 `pass` · 请求耗时 1681.1 秒 · 3,908,660 Token

- 第 1 轮　[题面](OMP/r01/prompt.txt) · [完整回复](OMP/r01/answer.md) · [交付目录](OMP/r01/) · [页面源码](OMP/r01/index.html) · [运行说明](OMP/r01/README.md) · [回执摘要](OMP/r01/receipt.json)
- 第 2 轮　[题面](OMP/r02/prompt.txt) · [完整回复](OMP/r02/answer.md) · [交付目录](OMP/r02/) · [页面源码](OMP/r02/index.html) · [运行说明](OMP/r02/README.md) · [回执摘要](OMP/r02/receipt.json)

|范围|分项|分值 / 5|依据|
|---|---|---:|---|
|r01|整体审美与辨识度|5|游侠的金边兜帽、发光双眼和肩鸦构成醒目的角色轮廓，远山与星空延伸至面板外。装备剪影和宝石高光在三列小格里依然能分辨，缩窄后保留角色特征。见 proof1/OMP/1920.png、proof1/OMP/1280-mouse-bow.png、proof1/OMP/390-touch-off.png。|
|r01|风格一致性与美术方向|5|从鸟首盾徽、月色和山林到金色分隔线、物品镶边都沿用暗青与暖金。槽位和背包复用同一套图形，空列表也有对应的背包和比较符号，禁用状态视觉一致。见 proof1/OMP/1920.png、proof1/OMP/390-touch-empty.png、proof1/OMP/1280-mouse-level.png。|
|r01|信息层级与排版|4|并排卡片、加深的换装后列及右对齐差值便于逐行读，战报独立成区。大窗卡片与表格间距过大，窄屏长剑格内等级、锁、缩小的剑图和三行名称较拥挤。见 proof1/OMP/1920.png、proof1/OMP/390-touch-sword.png、proof1/OMP/1280-mouse-bow.png。|
|r01|属性比较与状态可读性|5|攻防及两项伤害都有箭头和符号，受伤增加以不利色标记。空槽无加成，锁定可穿、可卸写在操作旁，限级同时报当前与所需等级。旧战报标出装备变更。见 proof1/OMP/1280-mouse-bow.png、proof1/OMP/390-touch-sword.png、proof1/OMP/390-touch-pendantOn.png、proof1/OMP/1280-mouse-level.png。|
|r01|响应式布局与可操作性|4|六条输入路径均通，窄屏顶部可直接出战，选择后比较区和装备键同时可见。键选长弓后焦点仍在第二格，需继续穿过其余物品才能 Tab 到装备键。浮层会暂时遮住部分背包，操作未被阻断。见 proof1/OMP/390-keys.json、proof1/OMP/390-keys-bowOn.png、proof1/OMP/390-touch-fight.png、proof1/OMP/1280-keys.json。|
|r01|动效与战斗反馈|4|浮动提示与持久战报同步，连续出战清楚标出较上场造成 +12、受到 +2；更换装备后显示上场属性。过渡主要是提示滑入淡出，战报数值直接切换，窄屏较上场一行贴近视口底边。见 proof1/OMP/390-again.png、proof1/OMP/1280-mouse-level.png、proof1/OMP/390-keys.json。|
|r01|功能完整性与性能|5|逻辑与基线一致，逐件试装、三排序与筛选组合、战斗和重置通过，两段演示均播完。三尺寸各预热一次测三次，90 帧回放的帧间隔 P95 中位数均为 6.3 ms，1280 最大单帧 13.5 ms。见 proof1/OMP/1280-mouse-fight.png、proof1/OMP/checks.json、proof1/OMP/meta.json、proof1/OMP/media.json、proof1/OMP/perf.json。|
|r02|整体审美与辨识度|5|旅人宽檐帽、肩上渡鸦与远山落日形成清楚的剪影，倾斜贴图、书脊阴影和层叠页边让整本手札有体积。宽窄屏都能辨认人物、装备和鸟形商队标志。见 proof2/OMP/1280-mouse-bow.png、proof2/OMP/1920.png、proof2/OMP/390-touch-start.png。|
|r02|风格一致性与美术方向|5|同操作对照可见夜营面板改为亚麻底上的装订册，换了人物构图、图格边界、标题和对比卡造型。墨绿书签、赭色图标、羽笔标题贯穿选择、空列表及战报，克制的自然色与隐约的地形线契合旅行主题。见 proof2/OMP/pair1280-3.png、proof2/OMP/390-touch-empty.png、proof2/OMP/1920.png。|
|r02|信息层级与排版|4|当前与候选平行排布，浅底强调换装后列，限制紧邻操作键。大窗右栏表格上下留白过大，窄屏纸面颗粒与密集小字相邻，长剑格还要同时容纳锁、品质及已装备标记。见 proof2/OMP/1920.png、proof2/OMP/390-touch-level.png、proof2/OMP/1280-mouse-bow.png。|
|r02|属性比较与状态可读性|5|攻防与战斗损益都有方向箭头和正负号，受伤增加的 +2 单独提示。空槽、锁定可穿戴、限级假设值均有文字，需 12 级与当前 8 级并列。换装后仍可核对旧战报和当时属性。见 proof2/OMP/1280-mouse-bow.png、proof2/OMP/390-touch-sword.png、proof2/OMP/390-touch-level.png、proof2/OMP/390-touch-empty.png。|
|r02|响应式布局与可操作性|4|六条路径均能完成。窄屏选择后比较区和装备键完整出现，战报自动进入视口。键选长弓后仍停在第二格，前向 Tab 到装备需 8 次，顶部提示会短时遮住首排物品。见 proof2/OMP/390-keys-bowOn.png、proof2/OMP/390-touch-fight.png、proof2/OMP/motion.json。|
|r02|动效与战斗反馈|4|候选在 240 ms 内浮现，战报有 300 ms 淡入。连续两战清楚给出造成 +12、受到 +2，旧装备战报有变更标识。重新选择默认长弓时只重播候选浮现，窄屏折起装备栏时看不到槽位底色反馈，仍有文字提示。减少动态设置生效。见 proof2/OMP/390-keys.json、proof2/OMP/390-again.png、proof2/OMP/390-keys-bowOn.png、proof2/OMP/1280-mouse-level.png、proof2/OMP/motion.json。|
|r02|功能完整性与性能|5|逻辑摘要、九件装备与基线一致，逐件预览、穿脱、48 种筛选排序组合、重置和双端回归通过。两端共 20 组对照图及四段演示可用。三尺寸各预热一次、三测各 90 帧，帧间隔 P95 中位数均为 6.3 ms。见 proof2/OMP/pair1280-3.png、proof2/OMP/checks.json、proof2/OMP/media.json、proof2/OMP/meta.json、proof2/OMP/perf.json。|

P0 4/4，P1 16/16，r01 必需项无未测。逐项结果见 proof1/OMP/checks.json。两窗口各测鼠标、纯键盘及 Chrome 模拟触控，非真机。；P0 4/4，P1 16/16。r02 必需项无未测。两窗口各测鼠标、纯键盘及 Chrome 模拟触控，未用实体手机。逐项记录见 proof2/OMP/checks.json。

- 窄屏战斗提示短时覆盖首排物品，键选靠前物品后需多次 Tab 到装备按钮。
- 窄屏出战提示会短暂覆盖首排物品，键盘从前排物品到确认键的路径较长。
- 操作说明仍称金框表示选中，实物为墨绿边框和书签，见 OMP/r02/README.md、proof2/OMP/1280-mouse-bow.png。

## 匿名偏好

合并结果为 Codex。

- [第 1 次](review/v1/verdict1.json) 左 Codex，右 OMP，选择 left。两轮双方均完成指定流程，排序后仍选中吊坠，装备后攻防为 19/19，重置回到 16/13。偏好左侧的主要原因是战后可直接复核换装取舍。左侧保留匕首与长弓、攻击 +6、防御 −2、造成伤害 +12、受到伤害 +2，并同屏显示实战造成 44、受到 13。右侧战果也正确，但战后两栏都显示长弓，四项差值归零（proof1/01L1280-battle.png、proof1/01R1280-battle.png、proof1/02L390-battle.png、proof1/02R390-battle.png）。第二轮右侧的装订线和书签有手札感，窄屏还能同时看背包与比较。左侧用淡山、墨圈和独立贴纸区分选中物与比较区，纸面更清爽，长剑全名、锁定说明与可穿戴状态集中在同一张卡片上（proof1/02L1280-bow.png、proof1/02R1280-bow.png、proof1/02L390-sword.png、proof1/02R390-sword.png）。键盘按 Enter 选弓后，左侧桌面直接聚焦装备，窄屏再按两次 Tab 即可，右侧均需八次 Tab（proof1/02L1280.json、proof1/02R1280.json、proof1/02L390.json、proof1/02R390.json 的 keys）。
- [第 2 次](review/v2/verdict1.json) 左 OMP，右 Codex，选择 right。两轮双方均能穿戴锁定长剑、拦截超等级装备、恢复空筛选并在排序后装备吊坠，最终攻防 19/19，重置回 16/13（proof1/summary.txt）。首轮手机出战后，右侧仍能同屏核对匕首换长弓的攻击 +6、防御 -2 和实战造成 44、受到 13，左侧两栏已变成同一把弓，差值归零（proof1/R1-390-touch-fight.png、proof1/L1-390-touch-fight.png）。第二轮左侧的装订线、贴画和品质文字很有手札感，右侧用淡山、墨圈和独立贴纸区分选中物品与比较区，层次更清楚（proof1/L2-1280-mouse-bow.png、proof1/R2-1280-mouse-bow.png）。右侧窄屏还能同时核对吊坠带来的防御 +4、预计受伤 9→5 和上次实战受伤 13（proof1/R2-390-touch-final.png、proof1/L2-390-touch-final.png）。1280 宽下用正向 Tab 和 Enter，右侧选弓和换装后焦点依次直达装备、出战，左侧分别要再按 8、10 次 Tab（proof1/R2-1280-key.json、proof1/L2-1280-key.json）。综合更偏好右侧。

分项中的 proof1、proof2 路径以本题的 [review/main](review/main/) 为起点。评审副本中的匿名编号已在锁分后换为组名。