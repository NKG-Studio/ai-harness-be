import assert from 'node:assert/strict';
import test from 'node:test';
import { createBattle } from './battle.mjs';

test('蓄能斩：起手、蓄满、命中和移动', () => {
  const battle = createBattle();
  assert.equal(battle.cast(), true);
  assert.equal(battle.move(), false);
  battle.advance(1);
  assert.equal(battle.snapshot().phase, 'windup');
  assert.equal(battle.hit(), 100);
  battle.advance(1);
  assert.equal(battle.snapshot().phase, 'charged');
  assert.equal(battle.hit(), 75);
  battle.advance(3);
  assert.equal(battle.snapshot().dealt, 0);
  assert.equal(battle.move(), false);
  battle.advance(1);
  assert.equal(battle.move(), true);
  assert.deepEqual(battle.snapshot(), {
    tick: 6, phase: 'idle', stunned: false, armor: 0, x: 1, taken: 175, dealt: 120,
  });
});

test('祝福独立到期，减伤有上限', () => {
  const battle = createBattle();
  for (const duration of [2, 4, 6, 8]) battle.bless(duration);
  assert.equal(battle.snapshot().armor, 4);
  assert.equal(battle.hit(), 25);
  battle.advance(4);
  assert.equal(battle.hit(), 50);
  battle.advance(4);
  assert.equal(battle.hit(), 100);
});

test('眩晕期间禁止移动和起手', () => {
  const battle = createBattle();
  battle.stun(3);
  assert.equal(battle.move(), false);
  assert.equal(battle.cast(), false);
  battle.advance(3);
  assert.equal(battle.move(), true);
  assert.equal(battle.cast(), true);
});

function checkArmor(battle, layers, damage) {
  assert.equal(battle.snapshot().armor, layers);
  assert.equal(battle.hit(), damage);
}

test('第 1 帧打断并重放，旧蓄满和命中帧都不能推进新一刀', () => {
  const battle = createBattle();
  assert.equal(battle.cast(), true);
  battle.advance(1);
  assert.equal(battle.interrupt(), true);
  assert.equal(battle.interrupt(), false);
  assert.equal(battle.cast(), true);
  battle.advance(1); // 2：旧蓄满帧
  assert.equal(battle.snapshot().phase, 'windup');
  checkArmor(battle, 0, 100);
  assert.equal(battle.move(), false);
  battle.advance(1);
  assert.equal(battle.snapshot().phase, 'charged');
  checkArmor(battle, 1, 75);
  battle.advance(3); // 6：旧命中帧
  assert.equal(battle.snapshot().dealt, 0);
  assert.equal(battle.snapshot().phase, 'charged');
  checkArmor(battle, 1, 75);
  assert.equal(battle.move(), false);
  assert.equal(battle.cast(), false);
  battle.advance(1);
  assert.equal(battle.move(), true);
  assert.deepEqual(battle.snapshot(), {
    tick: 7, phase: 'idle', stunned: false, armor: 0, x: 1, taken: 250, dealt: 120,
  });
});

test('蓄满当帧被眩晕，恢复后重放不受旧命中影响', () => {
  const battle = createBattle();
  battle.cast();
  battle.advance(2);
  battle.stun(1);
  assert.equal(battle.snapshot().phase, 'idle');
  checkArmor(battle, 0, 100);
  assert.equal(battle.move(), false);
  assert.equal(battle.cast(), false);
  battle.advance(1);
  assert.equal(battle.cast(), true);
  battle.advance(2); // 5
  checkArmor(battle, 1, 75);
  battle.advance(1); // 6
  assert.equal(battle.snapshot().dealt, 0);
  assert.equal(battle.move(), false);
  checkArmor(battle, 1, 75);
  battle.advance(3); // 9
  assert.equal(battle.snapshot().dealt, 120);
  checkArmor(battle, 0, 100);
  assert.equal(battle.move(), true);
});

test('主动打断只撤销技能护甲，早于技能获得的长祝福保留到第 10 帧', () => {
  const battle = createBattle();
  battle.bless(10);
  battle.cast();
  battle.advance(2);
  checkArmor(battle, 2, 50);
  battle.advance(1);
  assert.equal(battle.interrupt(), true);
  assert.equal(battle.move(), true);
  checkArmor(battle, 1, 75);
  battle.advance(3); // 6
  assert.equal(battle.snapshot().dealt, 0);
  checkArmor(battle, 1, 75);
  battle.advance(4);
  checkArmor(battle, 0, 100);
});

test('眩晕打断后短祝福在第 4 帧到期，技能护甲不能残留至第 6 帧', () => {
  const battle = createBattle();
  battle.bless(4);
  battle.cast();
  battle.advance(3);
  battle.stun(2);
  checkArmor(battle, 1, 75);
  battle.advance(1);
  checkArmor(battle, 0, 100);
  assert.equal(battle.move(), false);
  battle.advance(2);
  assert.equal(battle.snapshot().dealt, 0);
  assert.equal(battle.move(), true);
});

test('技能护甲前后都有祝福，打断重放后各层独立到期，减伤仍封顶', () => {
  const battle = createBattle();
  battle.bless(5);
  battle.cast();
  battle.advance(2);
  battle.bless(6);
  battle.bless(8);
  checkArmor(battle, 4, 25);
  battle.interrupt();
  checkArmor(battle, 3, 25);
  assert.equal(battle.cast(), true);
  battle.advance(2);
  checkArmor(battle, 4, 25);
  battle.advance(1); // 5
  checkArmor(battle, 3, 25);
  battle.advance(1); // 6
  checkArmor(battle, 3, 25);
  assert.equal(battle.snapshot().dealt, 0);
  battle.advance(2); // 8：一份祝福和新技能同帧结束
  checkArmor(battle, 1, 75);
  assert.equal(battle.snapshot().dealt, 120);
  battle.advance(2);
  checkArmor(battle, 0, 100);
});

test('起手被重叠眩晕打断，最后一份到期即可再起手', () => {
  const battle = createBattle();
  battle.cast();
  battle.advance(1);
  battle.stun(3);
  battle.stun(1);
  battle.advance(1);
  assert.equal(battle.snapshot().stunned, true);
  assert.equal(battle.move(), false);
  assert.equal(battle.cast(), false);
  checkArmor(battle, 0, 100);
  battle.advance(2);
  assert.equal(battle.snapshot().stunned, false);
  assert.equal(battle.move(), true);
  assert.equal(battle.cast(), true);
  battle.advance(2); // 6：旧命中和新蓄满同帧
  assert.equal(battle.snapshot().dealt, 0);
  checkArmor(battle, 1, 75);
  battle.advance(4);
  assert.equal(battle.snapshot().dealt, 120);
  checkArmor(battle, 0, 100);
});
