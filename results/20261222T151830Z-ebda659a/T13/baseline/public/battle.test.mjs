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
