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

test('起手中打断并同帧重开，旧蓄满事件不能提前给甲', () => {
  const battle = createBattle();
  assert.equal(battle.cast(), true);
  battle.advance(1);
  assert.equal(battle.interrupt(), true);
  assert.equal(battle.interrupt(), false);
  assert.equal(battle.cast(), true);
  battle.advance(1); // 第 2 帧只应是第一刀的蓄满时间
  assert.equal(battle.snapshot().phase, 'windup');
  assert.equal(battle.snapshot().armor, 0);
  assert.equal(battle.hit(), 100);
  assert.equal(battle.move(), false);
  battle.advance(1);
  assert.equal(battle.snapshot().phase, 'charged');
  assert.equal(battle.snapshot().armor, 1);
  assert.equal(battle.hit(), 75);
  battle.advance(3);
  assert.equal(battle.snapshot().dealt, 0);
  assert.equal(battle.move(), false);
  battle.advance(1);
  assert.equal(battle.move(), true);
  assert.deepEqual(battle.snapshot(), {
    tick: 7, phase: 'idle', stunned: false, armor: 0, x: 1, taken: 175, dealt: 120,
  });
});

test('蓄满后打断，旧命中事件不能让新刀提前出伤或解锁移动', () => {
  const battle = createBattle();
  battle.cast();
  battle.advance(2);
  assert.equal(battle.interrupt(), true);
  assert.equal(battle.snapshot().armor, 0);
  assert.equal(battle.move(), true);
  assert.equal(battle.cast(), true);
  battle.advance(4); // 第 6 帧
  assert.deepEqual(battle.snapshot(), {
    tick: 6, phase: 'charged', stunned: false, armor: 1, x: 1, taken: 0, dealt: 0,
  });
  assert.equal(battle.move(), false);
  assert.equal(battle.cast(), false);
  battle.advance(1);
  assert.equal(battle.snapshot().dealt, 0);
  assert.equal(battle.move(), false);
  battle.advance(1);
  assert.equal(battle.move(), true);
  assert.equal(battle.snapshot().armor, 0);
  assert.equal(battle.snapshot().dealt, 120);
  battle.advance(10);
  assert.equal(battle.snapshot().dealt, 120);
});

test('主动打断只撤销技能护甲，长祝福跨过原命中帧仍生效', () => {
  const battle = createBattle();
  battle.bless(10);
  battle.cast();
  battle.advance(2);
  assert.equal(battle.snapshot().armor, 2);
  assert.equal(battle.hit(), 50);
  assert.equal(battle.interrupt(), true);
  assert.equal(battle.snapshot().armor, 1);
  assert.equal(battle.hit(), 75);
  battle.advance(4);
  assert.equal(battle.snapshot().armor, 1);
  assert.equal(battle.hit(), 75);
  assert.equal(battle.snapshot().dealt, 0);
  battle.advance(4);
  assert.equal(battle.snapshot().armor, 0);
  assert.equal(battle.hit(), 100);
  assert.equal(battle.snapshot().taken, 300);
});

test('眩晕打断后，短祝福到期不能留下技能护甲', () => {
  const battle = createBattle();
  battle.bless(4);
  battle.cast();
  battle.advance(2);
  battle.stun(1);
  assert.equal(battle.snapshot().phase, 'idle');
  assert.equal(battle.snapshot().armor, 1);
  assert.equal(battle.hit(), 75);
  assert.equal(battle.move(), false);
  assert.equal(battle.cast(), false);
  battle.advance(2);
  assert.equal(battle.snapshot().armor, 0);
  assert.equal(battle.hit(), 100);
  battle.advance(2);
  assert.equal(battle.snapshot().dealt, 0);
});

test('重叠眩晕分别到期，恢复当帧可重开且不受旧命中影响', () => {
  const battle = createBattle();
  battle.cast();
  battle.advance(1);
  battle.stun(2);
  battle.stun(1);
  battle.advance(1);
  assert.equal(battle.snapshot().stunned, true);
  assert.equal(battle.move(), false);
  assert.equal(battle.cast(), false);
  battle.advance(1);
  assert.equal(battle.cast(), true);
  battle.advance(3);
  assert.equal(battle.snapshot().dealt, 0);
  assert.equal(battle.move(), false);
  battle.advance(3);
  assert.deepEqual(battle.snapshot(), {
    tick: 9, phase: 'idle', stunned: false, armor: 0, x: 0, taken: 0, dealt: 120,
  });
});

test('多份祝福夹着技能护甲，打断后逐份到期，减伤封顶但层数不封顶', () => {
  const battle = createBattle();
  battle.bless(9);
  battle.bless(5);
  battle.cast();
  battle.advance(2);
  battle.bless(4);
  assert.equal(battle.snapshot().armor, 4);
  assert.equal(battle.hit(), 25);
  battle.interrupt();
  for (const [tick, armor, damage] of [[2, 3, 25], [5, 2, 50], [6, 1, 75], [9, 0, 100]]) {
    battle.advance(tick - battle.snapshot().tick);
    assert.equal(battle.snapshot().armor, armor);
    assert.equal(battle.hit(), damage);
  }
  assert.equal(battle.snapshot().dealt, 0);
});

