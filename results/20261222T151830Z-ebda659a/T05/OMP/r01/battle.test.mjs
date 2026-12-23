import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from './battle.mjs';

function fighter(overrides) {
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

for (const [label, args, expected] of [
  ['非暴击忽略暴击倍率，0.29 × 100 正好为 29', { attack: 100, mult: 0.29 }, 29],
  ['减伤补数按十进制计算', { attack: 100, reductions: [0.9] }, 10],
  ['多个减伤连乘，0.7 × 0.7 正好为 0.49', { attack: 100, reductions: [0.3, 0.3] }, 49],
  ['小数攻击与暴击，防御和减伤结算前不取整', {
    attack: 12.5, mult: 1.5, crit: true, critMult: 1.6, defender: { defense: 50 }, reductions: [0.2, 0.25],
  }, 12],
  ['小数防御', { attack: 25, defender: { defense: 12.5 } }, 22],
  ['负防御按零处理', { defender: { defense: -50 } }, 10],
  ['略小于整数不向上修正', { attack: 9.999999999999998 }, 9],
  ['科学计数法', { attack: 3e8, mult: 1e-7 }, 30],
  ['完整减伤', { reductions: [0.1, 1, 0.5] }, 0],
]) {
  test(label, () => {
    const { defender, events } = resolve(scenario(args));
    assert.deepEqual(events, [
      { type: 'hit', target: 'defender', damage: expected },
      { type: 'hpLoss', target: 'defender', amount: expected, hp: 100 - expected },
    ]);
    assert.equal(defender.hp, 100 - expected);
  });
}

test('跨时间、同时间稳定击破，持盾者死亡后仍依次反击，吸血在前且只算实扣', () => {
  const input = scenario({
    attacker: { hp: 2, defense: 999, shields: [shield('a', 0, 3, 80)] },
    defender: { hp: 11, shields: [shield('late', 5, 3, 4), shield('z', 1, 2, 2), shield('b', 1, 1, 3)] },
    attack: 200, steal: 0.5,
  });
  const original = structuredClone(input);
  const result = resolve(input);
  assert.deepEqual(input, original);
  assert.deepEqual(result.attacker, fighter({ hp: 1, defense: 999 }));
  assert.deepEqual(result.defender, fighter({ hp: 0 }));
  assert.deepEqual(result.events, [
    { type: 'hit', target: 'defender', damage: 200 },
    { type: 'shieldAbsorb', target: 'defender', shieldId: 'z', amount: 2, remaining: 0 },
    { type: 'shieldBreak', target: 'defender', shieldId: 'z' },
    { type: 'counterQueued', shieldId: 'z', damage: 2 },
    { type: 'shieldAbsorb', target: 'defender', shieldId: 'b', amount: 1, remaining: 0 },
    { type: 'shieldBreak', target: 'defender', shieldId: 'b' },
    { type: 'counterQueued', shieldId: 'b', damage: 3 },
    { type: 'shieldAbsorb', target: 'defender', shieldId: 'late', amount: 3, remaining: 0 },
    { type: 'shieldBreak', target: 'defender', shieldId: 'late' },
    { type: 'counterQueued', shieldId: 'late', damage: 4 },
    { type: 'hpLoss', target: 'defender', amount: 11, hp: 0 },
    { type: 'death', target: 'defender' },
    { type: 'lifesteal', target: 'attacker', amount: 5, hp: 7 },
    { type: 'counter', target: 'attacker', shieldId: 'z', damage: 2 },
    { type: 'shieldAbsorb', target: 'attacker', shieldId: 'a', amount: 2, remaining: 1 },
    { type: 'hpLoss', target: 'attacker', amount: 0, hp: 7 },
    { type: 'counter', target: 'attacker', shieldId: 'b', damage: 3 },
    { type: 'shieldAbsorb', target: 'attacker', shieldId: 'a', amount: 1, remaining: 0 },
    { type: 'shieldBreak', target: 'attacker', shieldId: 'a' },
    { type: 'hpLoss', target: 'attacker', amount: 2, hp: 5 },
    { type: 'counter', target: 'attacker', shieldId: 'late', damage: 4 },
    { type: 'hpLoss', target: 'attacker', amount: 4, hp: 1 },
  ]);
});

test('恰好破盾仍触发反击，反击消耗一次保命，目标死亡后停止', () => {
  const { attacker, defender, events } = resolve(scenario({
    attacker: { hp: 3, save: true, shields: [shield('new', 2, 2, 8), shield('old', 1, 1, 9)] },
    defender: { save: true, shields: [shield(1, 1, 2, 6), shield(2, 2, 3, 1), shield(3, 3, 5, 7)] },
    steal: 1,
  }));
  assert.deepEqual(attacker, fighter({ hp: 0 }));
  assert.deepEqual(defender, fighter({ save: true }));
  const byType = type => events.filter(e => e.type === type);
  assert.deepEqual(byType('shieldBreak').map(e => e.shieldId), [1, 2, 3, 'old', 'new']);
  assert.deepEqual(byType('counterQueued').map(e => e.shieldId), [1, 2, 3]);
  assert.deepEqual(byType('counter').map(e => e.shieldId), [1, 2]);
  assert.deepEqual(byType('save'), [{ type: 'save', target: 'attacker' }]);
  assert.deepEqual(byType('hpLoss').map(e => e.amount), [0, 2, 1]);
  assert.deepEqual(byType('lifesteal'), []);
  assert.deepEqual(events.at(-1), { type: 'death', target: 'attacker' });
});

test('满额致死和溢出致死均保留 1，仅按实际掉血吸血', () => {
  for (const attack of [10, 150]) {
    const { attacker, defender, events } = resolve(scenario({
      attacker: { hp: 10 }, defender: { hp: 10, save: true }, attack, steal: 0.5,
    }));
    assert.deepEqual(defender, fighter({ hp: 1 }));
    assert.equal(attacker.hp, 14);
    assert.deepEqual(events.slice(1), [
      { type: 'save', target: 'defender' },
      { type: 'hpLoss', target: 'defender', amount: 9, hp: 1 },
      { type: 'lifesteal', target: 'attacker', amount: 4, hp: 14 },
    ]);
  }
});

test('1 HP 保命时实扣为零；零伤害不触发保命或破盾', () => {
  const args = { attacker: { hp: 20 }, defender: { hp: 1, save: true }, steal: 1 };
  const saved = resolve(scenario(args));
  assert.deepEqual(saved.defender, fighter({ hp: 1 }));
  assert.equal(saved.attacker.hp, 20);
  assert.deepEqual(saved.events.map(e => e.type), ['hit', 'save', 'hpLoss']);
  const zero = resolve(scenario({ ...args, attack: 0.99, defender: { ...args.defender, shields: [shield(1, 1, 1, 20)] } }));
  assert.deepEqual(zero.events.map(e => e.type), ['hit', 'hpLoss']);
  assert.equal(zero.defender.save, true);
  assert.equal(zero.defender.shields[0].hp, 1);
});

test('剩余护盾按原顺序返回，零值护盾不再触发，无反击护盾只吸收', () => {
  const input = scenario({ defender: { shields: [
    shield('late', 9, 2), shield('empty', 0, 0, 50), shield('early', 1, 5), shield('mid', 3, 8, 20),
  ] } });
  const { attacker, defender, events } = resolve(input);
  assert.deepEqual(defender.shields, [shield('late', 9, 2), shield('mid', 3, 3, 20)]);
  assert.equal(attacker.hp, 100);
  assert.equal(defender.hp, 100);
  assert.deepEqual(events.map(e => e.type), ['hit', 'shieldAbsorb', 'shieldBreak', 'shieldAbsorb', 'hpLoss']);
  assert.equal(input.defender.shields[3].hp, 8);
  assert.notEqual(defender.shields[0], input.defender.shields[0]);
});

test('反击不复用主击倍率、减伤或吸血，反击破盾不会递归；非致死保命不消耗', () => {
  const result = resolve(scenario({
    attacker: { hp: 10, save: true, defense: 100, shields: [shield(1, 0, 2, 20)] },
    defender: { hp: 50, save: true, shields: [shield(2, 0, 5, 7)] },
    attack: 10, mult: 2, crit: true, critMult: 1.5, reductions: [0.5], steal: 1,
  }));
  assert.deepEqual(result.attacker, fighter({ hp: 15, save: true, defense: 100 }));
  assert.deepEqual(result.defender, fighter({ hp: 40, save: true }));
  assert.deepEqual(result.events.map(e => e.type), [
    'hit', 'shieldAbsorb', 'shieldBreak', 'counterQueued', 'hpLoss', 'lifesteal',
    'counter', 'shieldAbsorb', 'shieldBreak', 'hpLoss',
  ]);
});
test('吸血十进制边界与上限，事件只报有效治疗量', () => {
  for (const [hp, heal] of [[10, 29], [95, 5], [100, 0]]) {
    const result = resolve(scenario({ attacker: { hp }, attack: 100, steal: 0.29 }));
    assert.equal(result.attacker.hp, hp + heal);
    assert.deepEqual(result.events.at(-1), { type: 'lifesteal', target: 'attacker', amount: heal, hp: hp + heal });
  }
});

test('总伤害超过安全整数仍精确穿盾，返回值可序列化', () => {
  const max = Number.MAX_SAFE_INTEGER;
  const result = resolve(scenario({ attack: max, mult: 3, defender: {
    shields: [shield(1, 1, max), shield(2, 2, max), shield(3, 3, max - 1)],
  } }));
  assert.equal(result.defender.hp, 99);
  assert.equal(result.events[0].damage, '27021597764222973');
  assert.deepEqual(JSON.parse(JSON.stringify(result)), result);
});

test('开场任一方已死则不出手，也不消耗保命', () => {
  for (const side of ['attacker', 'defender']) {
    const { attacker, defender, ...attack } = scenario({ [side]: { hp: 0, save: true } });
    assert.deepEqual(resolve({ attacker, defender, ...attack }), { attacker, defender, events: [] });
  }
});
