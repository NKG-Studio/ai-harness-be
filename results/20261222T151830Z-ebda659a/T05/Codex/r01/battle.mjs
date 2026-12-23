/** Convert the decimal spelling of a JSON number to an exact fraction. */
function decimal(value) {
  const [mantissa, exponent = '0'] = String(value).split('e');
  const [whole, fraction = ''] = mantissa.split('.');
  const digits = BigInt(whole + fraction);
  const scale = fraction.length - Number(exponent);
  return scale >= 0
    ? [digits, 10n ** BigInt(scale)]
    : [digits * 10n ** BigInt(-scale), 1n];
}

function attackDamage({ attack, mult, crit, critMult, defender, reductions }) {
  const [def, unit] = decimal(Math.max(0, defender.defense));
  let numerator = 100n * unit;
  let denominator = numerator + def;

  for (const factor of [attack, mult, crit ? critMult : 1]) {
    const [n, d] = decimal(factor);
    numerator *= n;
    denominator *= d;
  }
  for (const rate of reductions) {
    const [n, d] = decimal(rate);
    numerator *= d - n;
    denominator *= d;
    if (numerator === 0n) return 0n;
  }
  return numerator / denominator;
}

function copyFighter(fighter) {
  return {
    ...fighter,
    shields: fighter.shields.filter(s => s.hp > 0).map(s => ({ ...s })),
  };
}

// Keep unbounded damage exact in JSON even when it exceeds a safe integer.
function eventAmount(value) {
  return value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : String(value);
}

export function resolve(input) {
  const attacker = copyFighter(input.attacker);
  const defender = copyFighter(input.defender);
  const events = [];
  const result = { attacker, defender, events };
  if (attacker.hp <= 0 || defender.hp <= 0) return result;

  const counters = [];

  // A separate stable ordering preserves the caller's order for surviving shields.
  // Each target's cursor advances past a broken shield only once across all hits.
  function receiver(fighter, target) {
    const shields = fighter.shields.toSorted((a, b) => a.created - b.created);
    let next = 0;

    return function receive(hit) {
      events.push({ ...hit, target, amount: eventAmount(hit.amount) });
      let remaining = hit.amount;
      while (remaining > 0n && next < shields.length) {
        const shield = shields[next];
        const shieldId = shield.id;
        const capacity = BigInt(shield.hp);
        const absorbed = remaining < capacity ? remaining : capacity;
        remaining -= absorbed;
        shield.hp -= Number(absorbed);
        events.push({ type: 'absorb', target, shieldId, amount: Number(absorbed), hp: shield.hp });
        if (shield.hp === 0) {
          next++;
          events.push({ type: 'break', target, shieldId });
          if (hit.type === 'attack' && shield.counter > 0) {
            const counter = { source: target, shieldId, amount: shield.counter };
            counters.push(counter);
            events.push({ type: 'queue', ...counter, target: hit.source });
          }
        }
      }

      if (remaining === 0n) return 0;
      const before = fighter.hp;
      if (remaining >= BigInt(before)) {
        fighter.hp = fighter.save ? 1 : 0;
        if (fighter.save) {
          fighter.save = false;
          events.push({ type: 'save', target });
        }
      } else {
        fighter.hp -= Number(remaining);
      }
      const lost = before - fighter.hp;
      events.push({ type: 'hpLoss', target, amount: lost, hp: fighter.hp });
      if (fighter.hp === 0) events.push({ type: 'death', target });
      return lost;
    };
  }

  const takeAttack = receiver(defender, 'defender');
  const lost = takeAttack({ type: 'attack', source: 'attacker', amount: attackDamage(input) });
  if (lost > 0 && input.steal > 0) {
    const [n, d] = decimal(input.steal);
    const healing = BigInt(lost) * n / d;
    const room = BigInt(attacker.maxHp - attacker.hp);
    const amount = Number(healing < room ? healing : room);
    attacker.hp += amount;
    events.push({ type: 'steal', target: 'attacker', amount, hp: attacker.hp });
  }

  if (counters.length) {
    const takeCounter = receiver(attacker, 'attacker');
    for (const counter of counters) {
      if (attacker.hp === 0) break;
      takeCounter({ ...counter, type: 'counter', amount: BigInt(counter.amount) });
    }
  }

  for (const fighter of [attacker, defender]) {
    fighter.shields = fighter.shields.filter(s => s.hp > 0);
  }
  return result;
}
