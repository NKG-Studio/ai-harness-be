const WINDUP = 2;
const HOLD = 4;

export function createSlash(clock, effects, strike) {
  let phase = 'idle';

  function charge() {
    if (phase !== 'windup') return;
    phase = 'charged';
    effects.grant('armor', HOLD);
  }

  function release() {
    if (phase !== 'charged') return;
    phase = 'idle';
    strike(120);
  }

  function cast() {
    if (phase !== 'idle' || effects.count('stun')) return false;
    phase = 'windup';
    clock.after(WINDUP, charge);
    clock.after(WINDUP + HOLD, release);
    return true;
  }

  function interrupt() {
    if (phase === 'idle') return false;
    if (phase === 'charged') effects.removeOne('armor');
    phase = 'idle';
    return true;
  }

  return { cast, interrupt, phase: () => phase };
}
