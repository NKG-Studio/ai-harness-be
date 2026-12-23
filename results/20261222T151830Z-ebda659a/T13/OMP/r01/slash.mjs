const WINDUP = 2;
const HOLD = 4;

export function createSlash(clock, effects, strike) {
  let current = null;

  function phase() {
    if (!current) return 'idle';
    return current.removeArmor ? 'charged' : 'windup';
  }

  function cast() {
    if (current || effects.count('stun')) return false;
    // 同帧也能打断再起手，回调只认本次施法实例。
    const action = { removeArmor: null };
    current = action;
    clock.after(WINDUP, () => {
      if (current !== action) return;
      action.removeArmor = effects.add('armor');
    });
    clock.after(WINDUP + HOLD, () => {
      if (current !== action) return;
      finish();
      strike(120);
    });
    return true;
  }

  function finish() {
    if (!current) return false;
    current.removeArmor?.();
    current = null;
    return true;
  }

  return { cast, interrupt: finish, phase };
}
