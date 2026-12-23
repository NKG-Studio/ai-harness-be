import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.argv[2];
if (!root) throw new Error('用法：node check.mjs <含 battle.mjs 的参评目录>');

let createBattle;
try {
  ({ createBattle } = await import(pathToFileURL(resolve(root, 'battle.mjs')).href));
  const battle = createBattle();
  for (const key of ['cast', 'interrupt', 'bless', 'stun', 'move', 'hit', 'advance', 'snapshot']) {
    assert.equal(typeof battle[key], 'function', key);
  }
  assert.deepEqual(battle.snapshot(), {
    tick: 0, phase: 'idle', stunned: false, armor: 0, x: 0, taken: 0, dealt: 0,
  });
  console.log('PASS P0 入口、接口和初始状态');
} catch (error) {
  console.error('FAIL P0 入口、接口和初始状态', error);
  process.exit(1);
}

function check(name, run) {
  try {
    run();
    console.log('PASS P1', name);
  } catch (error) {
    process.exitCode = 1;
    console.error('FAIL P1', name, error);
  }
}

// 同时检查图标、实际承伤和移动，不从待测技能内部读取预期。
function probe(battle, tick, phase, armor, dealt, stunned = false) {
  const { x, taken } = battle.snapshot();
  const state = { tick, phase, stunned, armor, x, taken, dealt };
  assert.deepEqual(battle.snapshot(), state);
  const damage = Math.max(25, 100 - armor * 25);
  const movable = phase === 'idle' && !stunned;
  assert.equal(battle.hit(), damage, `第 ${tick} 帧承伤`);
  assert.equal(battle.move(), movable, `第 ${tick} 帧移动`);
  assert.deepEqual(battle.snapshot(), { ...state, x: x + Number(movable), taken: taken + damage });
}

check('A 正常连招、叠层上限和整段推进', () => {
  const b = createBattle();
  for (const frames of [2, 3, 6, 9]) b.bless(frames);
  assert.equal(b.cast(), true);
  b.advance(0);
  probe(b, 0, 'windup', 4, 0);
  b.advance(2);
  assert.equal(b.cast(), false);
  probe(b, 2, 'charged', 4, 0);
  b.advance(3);
  probe(b, 5, 'charged', 3, 0);
  b.advance(1);
  assert.equal(b.interrupt(), false);
  probe(b, 6, 'idle', 1, 120);
  assert.equal(b.cast(), true);
  b.advance(15);
  probe(b, 21, 'idle', 0, 240);
});

check('B 单次打断、重复打断和空闲回放', () => {
  for (let cut = 0; cut < 6; cut++) {
    const b = createBattle();
    assert.equal(b.cast(), true);
    b.advance(cut);
    assert.equal(b.interrupt(), true);
    assert.equal(b.interrupt(), false);
    for (let tick = cut; tick <= 8; tick++) {
      probe(b, tick, 'idle', 0, 0);
      b.advance(1);
    }
  }
});

check('C 起手中断后重施的蓄满帧', () => {
  const b = createBattle();
  b.cast();
  b.advance(1);
  assert.equal(b.interrupt(), true);
  assert.equal(b.cast(), true);
  b.advance(1);
  probe(b, 2, 'windup', 0, 0);
  b.advance(1);
  probe(b, 3, 'charged', 1, 0);
});

check('D 蓄满中断后重施的命中帧', () => {
  for (let cut = 2; cut < 6; cut++) {
    const b = createBattle();
    b.cast();
    b.advance(cut);
    assert.equal(b.interrupt(), true);
    assert.equal(b.cast(), true);
    for (let age = 0; age <= 8; age++) {
      const phase = age < 2 ? 'windup' : age < 6 ? 'charged' : 'idle';
      probe(b, cut + age, phase, Number(phase === 'charged'), age < 6 ? 0 : 120);
      b.advance(1);
    }
  }
});

check('E 眩晕打断、重叠到期与解控重施', () => {
  const b = createBattle();
  b.cast();
  b.advance(1);
  b.stun(2);
  b.stun(1);
  b.advance(1);
  probe(b, 2, 'idle', 0, 0, true);
  assert.equal(b.cast(), false);
  b.advance(1);
  assert.equal(b.cast(), true);
  b.advance(3);
  probe(b, 6, 'charged', 1, 0);
  b.advance(3);
  probe(b, 9, 'idle', 0, 120);
});

check('F 不同来源护甲的提前解除和独立到期', () => {
  for (const viaStun of [false, true]) {
    const b = createBattle();
    b.bless(10);
    b.cast();
    b.advance(3);
    b.bless(2);
    probe(b, 3, 'charged', 3, 0);
    if (viaStun) b.stun(2);
    else assert.equal(b.interrupt(), true);
    probe(b, 3, 'idle', 2, 0, viaStun);
    b.advance(2);
    probe(b, 5, 'idle', 1, 0);
    b.advance(1);
    probe(b, 6, 'idle', 1, 0);
    b.advance(4);
    probe(b, 10, 'idle', 0, 0);
  }
});

check('G 连续中断、同帧事件和多场隔离', () => {
  const a = createBattle();
  const b = createBattle();
  b.cast();
  a.cast();
  a.advance(2);
  a.stun(1);
  a.bless(3);
  probe(a, 2, 'idle', 1, 0, true);
  a.advance(1);
  assert.equal(a.cast(), true);
  a.advance(1);
  assert.equal(a.interrupt(), true);
  assert.equal(a.cast(), true);
  b.advance(6);
  probe(b, 6, 'idle', 0, 120);
  a.advance(1);
  probe(a, 5, 'windup', 0, 0);
  a.advance(4);
  probe(a, 9, 'charged', 1, 0);
  a.advance(1);
  probe(a, 10, 'idle', 0, 120);
  a.advance(20);
  probe(a, 30, 'idle', 0, 120);
});
