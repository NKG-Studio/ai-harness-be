import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from './battle.mjs';

function fighter(overrides = {}) {
  return { hp: 100, maxHp: 100, defense: 0, save: false, shields: [], ...overrides };
}

function shield(id, created, hp, counter = 0) {
  return { id, created, hp, counter };
}

function scenario({ attacker, defender, ...options } = {}) {
  return {
    attacker: fighter(attacker), defender: fighter(defender),
    attack: 10, mult: 1, crit: false, critMult: 2, reductions: [], steal: 0,
    ...options,
  };
}

test('decimal boundaries, fractional defense and a single final floor', () => {
  const cases = [
    [{ attack: 100, mult: 0.29 }, 29],
    [{ attack: 100, reductions: [0.9] }, 10],
    [{ attack: 0.7, mult: 10, critMult: 30 }, 7],
    [{ attack: 10.05, mult: 10, defender: { defense: 0.5 } }, 100],
    [{ attack: 7, mult: 1.5, crit: true, critMult: 2, defender: { defense: 50 },
       reductions: [0.2, 0.1] }, 10],
    [{ attack: 100, reductions: [0.5, 0.5] }, 25],
    [{ attack: 1e-7, mult: 3e7 }, 3],
    [{ attack: 3, defender: { defense: -20 } }, 3],
    [{ attack: 1, reductions: [1e-20] }, 0],
  ];
  for (const [options, expected] of cases) {
    const result = resolve(scenario(options));
    assert.equal(result.events[0].amount, expected, JSON.stringify(options));
    assert.equal(result.defender.hp, 100 - expected);
  }
});

test('compare a range of decimal inputs against integer tenths', () => {
  for (let i = 1; i <= 300; i++) {
    const m = i % 31, c = i % 2 ? 17 : 10, d = i % 47;
    const r = i % 11, s = i % 7;
    const expected = Math.floor(i * m * c * 100 * (10 - r) * (10 - s) /
      (100000 * (100 + d)));
    const result = resolve(scenario({
      attack: i / 10, mult: m / 10, crit: Boolean(i % 2), critMult: 1.7,
      defender: { defense: d }, reductions: [r / 10, s / 10],
    }));
    assert.equal(result.events[0].amount, expected, 'case ' + i);
  }
});

test('stable break order, both saves, actual loss, healing then fixed non-recursive counters', () => {
  const input = scenario({
    attack: 62, reductions: [0.5], steal: 0.5,
    attacker: { hp: 3, defense: 900, save: true, shields: [shield('X', 1, 3, 999)] },
    defender: { hp: 10, save: true, shields: [
      shield('C', 2, 5, 2), shield('B', 1, 3, 5), shield('A', 1, 4, 5),
    ] },
  });
  const original = structuredClone(input);
  const result = resolve(input);
  const a = 'attacker', d = 'defender';
  assert.deepEqual(result, {
    attacker: fighter({ hp: 0, defense: 900 }),
    defender: fighter({ hp: 1 }),
    events: [
      { type: 'attack', source: a, target: d, amount: 31 },
      { type: 'absorb', target: d, shieldId: 'B', amount: 3, hp: 0 },
      { type: 'break', target: d, shieldId: 'B' },
      { type: 'queue', source: d, target: a, shieldId: 'B', amount: 5 },
      { type: 'absorb', target: d, shieldId: 'A', amount: 4, hp: 0 },
      { type: 'break', target: d, shieldId: 'A' },
      { type: 'queue', source: d, target: a, shieldId: 'A', amount: 5 },
      { type: 'absorb', target: d, shieldId: 'C', amount: 5, hp: 0 },
      { type: 'break', target: d, shieldId: 'C' },
      { type: 'queue', source: d, target: a, shieldId: 'C', amount: 2 },
      { type: 'save', target: d },
      { type: 'hpLoss', target: d, amount: 9, hp: 1 },
      { type: 'steal', target: a, amount: 4, hp: 7 },
      { type: 'counter', source: d, target: a, shieldId: 'B', amount: 5 },
      { type: 'absorb', target: a, shieldId: 'X', amount: 3, hp: 0 },
      { type: 'break', target: a, shieldId: 'X' },
      { type: 'hpLoss', target: a, amount: 2, hp: 5 },
      { type: 'counter', source: d, target: a, shieldId: 'A', amount: 5 },
      { type: 'save', target: a },
      { type: 'hpLoss', target: a, amount: 4, hp: 1 },
      { type: 'counter', source: d, target: a, shieldId: 'C', amount: 2 },
      { type: 'hpLoss', target: a, amount: 1, hp: 0 },
      { type: 'death', target: a },
    ],
  });
  assert.deepEqual(input, original);
  assert.deepEqual(resolve(input), result);
});

test('dead owner counters, overkill excluded, stop immediately on target death', () => {
  const result = resolve(scenario({
    attack: 1000, steal: 1, attacker: { hp: 1 },
    defender: { hp: 4, shields: [shield(1, 0, 2, 5), shield(2, 1, 3, 20)] },
  }));
  assert.equal(result.attacker.hp, 0);
  assert.equal(result.defender.hp, 0);
  assert.deepEqual(result.events.map(e => e.type), [
    'attack', 'absorb', 'break', 'queue', 'absorb', 'break', 'queue',
    'hpLoss', 'death', 'steal', 'counter', 'hpLoss', 'death',
  ]);
  assert.equal(result.events.find(e => e.type === 'steal').amount, 4);
  assert.equal(result.events.find(e => e.type === 'counter').shieldId, 1);
});

test('exact shield break queues even without HP loss, counters share shield state', () => {
  const result = resolve(scenario({
    attacker: { hp: 10, shields: [shield(2, 5, 9), shield(1, 3, 4, 40)] },
    defender: { hp: 10, shields: [shield(3, 0, 5, 2), shield(4, 1, 5, 6)] },
    steal: 1,
  }));
  assert.deepEqual(result.attacker, fighter({ hp: 10, shields: [shield(2, 5, 5)] }));
  assert.deepEqual(result.defender, fighter({ hp: 10 }));
  assert.deepEqual(result.events.map(e => e.type), [
    'attack', 'absorb', 'break', 'queue', 'absorb', 'break', 'queue',
    'counter', 'absorb', 'counter', 'absorb', 'break', 'absorb',
  ]);
});

test('partial absorption preserves survivor input order and does not mutate input', () => {
  const input = scenario({ defender: { shields: [
    shield('late', 9, 2), shield('old', 1, 1), shield('mid', 2, 12, 5),
  ] } });
  const result = resolve(input);
  assert.deepEqual(result.defender.shields, [shield('late', 9, 2), shield('mid', 2, 3, 5)]);
  assert.deepEqual(result.events.map(e => e.type), ['attack', 'absorb', 'break', 'absorb']);
  assert.equal(input.defender.shields[2].hp, 12);
  assert.notEqual(result.defender.shields[0], input.defender.shields[0]);
});

test('life steal floors exactly and respects available space', () => {
  for (const [hp, attack, expected] of [[1, 100, 29], [97, 100, 3], [1, 3, 0], [100, 50, 0]]) {
    const result = resolve(scenario({ attack, attacker: { hp }, steal: 0.29 }));
    assert.equal(result.attacker.hp, hp + expected);
    assert.equal(result.events.at(-1).amount, expected);
  }
});

test('one HP save is spent once and grants no healing', () => {
  const input = scenario({ attack: 1, attacker: { hp: 1 }, defender: { hp: 1, save: true }, steal: 1 });
  const first = resolve(input);
  assert.equal(first.defender.save, false);
  assert.equal(first.defender.hp, 1);
  assert.equal(first.attacker.hp, 1);
  assert.deepEqual(first.events.map(e => e.type), ['attack', 'save', 'hpLoss']);
  assert.equal(resolve({ ...input, defender: first.defender }).defender.hp, 0);
});

test('zero damage, empty shields and initially dead fighters', () => {
  const result = resolve(scenario({
    reductions: [1], defender: { save: true, shields: [shield(1, 0, 0, 5), shield(2, 1, 1, 3)] },
  }));
  assert.deepEqual(result.defender, fighter({ save: true, shields: [shield(2, 1, 1, 3)] }));
  assert.deepEqual(result.events.map(e => e.type), ['attack']);
  for (const side of ['attacker', 'defender']) {
    const input = scenario({ [side]: { hp: 0, save: true } });
    assert.deepEqual(resolve(input), { attacker: input.attacker, defender: input.defender, events: [] });
  }
});

test('large damage stays exact and JSON serializable', () => {
  const result = resolve(scenario({ attack: 1e21, mult: 1.1, defender: { hp: 2 } }));
  assert.equal(result.events[0].amount, '1100000000000000000000');
  assert.equal(result.defender.hp, 0);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), result);
});
