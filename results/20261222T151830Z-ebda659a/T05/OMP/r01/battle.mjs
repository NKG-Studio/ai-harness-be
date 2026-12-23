// 以 JSON 数值进入 JS 后的最短十进制表示为准，包括 1e-7 这类写法。
function fraction(value) {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError('伤害参数必须是非负有限数');
  }
  if (Number.isSafeInteger(value)) return [BigInt(value), 1n];

  const [mantissa, exponent = '0'] = String(value).split('e');
  const [whole, decimals = ''] = mantissa.split('.');
  const digits = BigInt(whole + decimals);
  const scale = decimals.length - Number(exponent);
  return scale > 0
    ? [digits, 10n ** BigInt(scale)]
    : [digits * 10n ** BigInt(-scale), 1n];
}

function attackDamage({ attack, mult, crit, critMult, defender, reductions }) {
  const [a, b] = fraction(attack);
  const [m, n] = fraction(mult);
  let numerator = a * m;
  let denominator = b * n;
  if (crit) {
    const [c, d] = fraction(critMult);
    numerator *= c;
    denominator *= d;
  }

  const [def, base] = fraction(Math.max(0, defender.defense));
  numerator *= 100n * base;
  denominator *= 100n * base + def;
  for (const rate of reductions) {
    const [r, unit] = fraction(rate);
    if (r > unit) throw new RangeError('减伤率不能超过 1');
    numerator *= unit - r;
    denominator *= unit;
  }
  return numerator / denominator;
}

function checkCount(value) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError('生命、护盾和反击伤害必须是非负安全整数');
  }
}

function copyFighter(input) {
  checkCount(input.hp);
  checkCount(input.maxHp);
  if (input.hp > input.maxHp) throw new RangeError('生命不能超过上限');
  const shields = [];
  for (const shield of input.shields) {
    checkCount(shield.hp);
    checkCount(shield.counter);
    if (shield.hp > 0) shields.push({ ...shield });
  }
  return { ...input, shields };
}

// 总伤害可能远大于安全整数，先与当前护盾或生命可承受的上限比较。
function capped(amount, limit) {
  return amount >= limit ? limit : Number(amount);
}

// 每个受击者只排一次序。稳定排序保留同时间的输入顺序，游标跨多次反击复用。
function damageReceiver(fighter, target, events, queue) {
  const shields = fighter.shields.length > 1
    ? fighter.shields.toSorted((a, b) => a.created - b.created)
    : fighter.shields;
  let next = 0;
  return function receive(damage) {
    while (damage > 0n && next < shields.length) {
      const shield = shields[next];
      const shieldId = shield.id;
      const amount = capped(damage, shield.hp);
      shield.hp -= amount;
      damage -= BigInt(amount);
      events.push({ type: 'shieldAbsorb', target, shieldId, amount, remaining: shield.hp });
      if (shield.hp === 0) {
        next++;
        events.push({ type: 'shieldBreak', target, shieldId });
        if (queue && shield.counter > 0) {
          queue.push(shield);
          events.push({ type: 'counterQueued', shieldId, damage: shield.counter });
        }
      }
    }

    let amount = capped(damage, fighter.hp);
    if (amount === fighter.hp && fighter.save) {
      fighter.save = false;
      amount--;
      events.push({ type: 'save', target });
    }
    fighter.hp -= amount;
    events.push({ type: 'hpLoss', target, amount, hp: fighter.hp });
    if (fighter.hp === 0) events.push({ type: 'death', target });
    return amount;
  };
}

// 在副本上原地压紧，存活护盾仍按输入顺序返回。
function removeBroken(shields) {
  let write = 0;
  for (const shield of shields) {
    if (shield.hp > 0) shields[write++] = shield;
  }
  shields.length = write;
}
/**
 * 返回独立状态和按执行顺序排列的事件。hit 为主击，counter 为出队反击；
 * 每次受击都以 hpLoss 记录实扣（含 0），死亡时再记 death。
 * lifesteal.amount 为实际回复。仅超出安全整数范围的 hit.damage 用十进制字符串。
 */
export function resolve(input) {
  const attacker = copyFighter(input.attacker);
  const defender = copyFighter(input.defender);
  const events = [];
  const result = { attacker, defender, events };
  if (!attacker.hp || !defender.hp) return result;

  const damage = attackDamage(input);
  events.push({
    type: 'hit', target: 'defender',
    damage: damage > Number.MAX_SAFE_INTEGER ? String(damage) : Number(damage),
  });
  const queue = [];
  const hit = damageReceiver(defender, 'defender', events, queue);
  const lost = hit(damage);
  if (lost > 0 && input.steal > 0) {
    const [rate, unit] = fraction(input.steal);
    const amount = capped(BigInt(lost) * rate / unit, attacker.maxHp - attacker.hp);
    attacker.hp += amount;
    events.push({ type: 'lifesteal', target: 'attacker', amount, hp: attacker.hp });
  }

  if (queue.length) {
    // 反击没有入队权限；持盾者即使已阵亡，也只检查反击目标是否存活。
    const counter = damageReceiver(attacker, 'attacker', events, null);
    for (const shield of queue) {
      if (attacker.hp === 0) break;
      events.push({ type: 'counter', target: 'attacker', shieldId: shield.id, damage: shield.counter });
      counter(BigInt(shield.counter));
    }
    removeBroken(attacker.shields);
  }
  removeBroken(defender.shields);
  return result;
}
