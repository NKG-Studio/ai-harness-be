battle.mjs 导出 resolve({attacker,defender,attack,mult,crit,critMult,reductions,steal})。双方均为 {hp,maxHp,defense,save,shields:[{id,created,hp,counter}]}，save 和 crit 为布尔，减伤为比例数组，counter=0 表示无。输入用 JSON 数值，生命护盾反击为整数，全部字段提供。返回 {attacker,defender,events}，事件格式自定并说明。
## 运行

在当前目录用 PowerShell 运行测试，无需安装依赖或启动服务。

```powershell
./runtime/node.exe --test battle.test.mjs
```

调用示例（Node.js 22.24.0，ES 模块）

```powershell
@'
import { resolve } from './battle.mjs';
const base = { hp: 20, maxHp: 20, defense: 0, save: false, shields: [] };
const result = resolve({
  attacker: { ...base, hp: 8 },
  defender: { ...base, shields: [{ id: 'ice', created: 1, hp: 5, counter: 3 }] },
  attack: 10, mult: 1.5, crit: false, critMult: 2, reductions: [], steal: 0.5,
});
console.log(JSON.stringify(result, null, 2));
'@ | ./runtime/node.exe --input-type=module
```

示例中，15 点伤害击破 5 点护盾，防守方损失 10 点生命。攻击方从 8 回到 13，再受 3 点反击，双方最终各有 10 点生命。

## 事件约定

数组顺序就是结算顺序。`target` 是本事件的作用对象，`source` 是伤害来源，取值均为 `attacker` 或 `defender`。`shieldId` 沿用输入的护盾 id。表中字段均在事件对象顶层。

| type | 除 type 外的字段 | 含义 |
| --- | --- | --- |
| attack | source, target, amount | 本次乘算取整后的伤害，尚未扣盾。即使为 0 也记录 |
| absorb | target, shieldId, amount, hp | 该盾吸收量和吸收后的盾值 |
| break | target, shieldId | 该盾本次降至 0 |
| queue | source, target, shieldId, amount | 击破后立即排入固定反击，尚未执行 |
| save | target | 致死判定触发，消耗保命 |
| hpLoss | target, amount, hp | 穿盾伤害大于 0 时记录实际扣血量及剩余生命。1 血保命时扣血量为 0 |
| death | target | 扣血后生命归零 |
| steal | target, amount, hp | 实际扣血和吸血率均大于 0 时记录实际回复量及回复后生命。取整或上限可使回复量为 0 |
| counter | source, target, shieldId, amount | 开始执行指定盾的反击，后接它造成的吸收、击破、保命、扣血及死亡事件（如有） |

主攻击结算到扣血、死亡和吸血完毕后，按 queue 顺序执行 counter。来源死亡不取消反击，目标死亡后剩余队项只保留 queue 记录。反击不计算任何倍率、防御、减伤和吸血，击破护盾也不再排队。

## 边界与输入范围

- 不修改输入。仅返回正盾值的护盾，保留原输入顺序。吸收时按数值型 created 升序，同刻保持输入顺序。初始空盾直接忽略，无击破事件。开局任一方生命为 0 时不发起攻击，事件为空。
- 假定字段完整、数值有限。生命、生命上限、盾值、反击为非负安全整数，生命不超过上限。攻击、倍率和吸血率非负，减伤率在 [0, 1] 内，负防御按 0 处理。不对其他非法输入做校验。
- 以传入 Number 的 String 表示为十进制值，用 BigInt 组成分数。主伤害只在所有乘算完成后整除一次，吸血按实际扣血单独整除一次。JSON 解析前已丢失的精度无法恢复。主伤害超过安全整数范围时，attack.amount 用十进制整数字符串表示，其余伤害与回复量均为数值。
