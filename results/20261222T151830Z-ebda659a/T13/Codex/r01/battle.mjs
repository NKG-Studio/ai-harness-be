import { createClock } from './clock.mjs';
import { createEffects } from './effects.mjs';
import { createSlash } from './slash.mjs';

// 每场战斗独立，从第 0 帧开始。命令按调用顺序立即生效。
// advance(n) 前进 n 帧（非负整数），逐帧完成到期事件后才交回控制。
// bless(n)、stun(n) 持续 n 帧（正整数），在当前帧 + n 的帧首失效。
// cast()、interrupt()、move() 返回操作是否成功。移动成功时 x 加 1。
// hit() 返回本次实际承伤。snapshot() 返回当前状态及累计承伤、输出。
export function createBattle() {
  const clock = createClock();
  const effects = createEffects(clock);
  let x = 0;
  let taken = 0;
  let dealt = 0;
  const slash = createSlash(clock, effects, damage => { dealt += damage; });

  function stun(frames) {
    effects.grant('stun', frames);
    slash.interrupt();
  }

  function move() {
    if (slash.phase() !== 'idle' || effects.count('stun')) return false;
    x++;
    return true;
  }

  function hit() {
    const damage = 100 - 25 * Math.min(3, effects.count('armor'));
    taken += damage;
    return damage;
  }

  function snapshot() {
    return {
      tick: clock.now(),
      phase: slash.phase(), // idle 空闲，windup 起手，charged 蓄满
      stunned: effects.count('stun') > 0,
      armor: effects.count('armor'),
      x, taken, dealt,
    };
  }

  return {
    advance: clock.advance,
    cast: slash.cast,
    interrupt: slash.interrupt,
    bless: frames => { effects.grant('armor', frames); },
    stun, move, hit, snapshot,
  };
}
